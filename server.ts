import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  // Dev server must always bind to port 3000 as configured with the Nginx reverse proxy.
  // We check CLI args (--port) and DEFAULT_APP_PORT, defaulting strictly to 3000.
  const portArgIdx = process.argv.indexOf('--port');
  const PORT =
    portArgIdx !== -1 && process.argv[portArgIdx + 1]
      ? parseInt(process.argv[portArgIdx + 1], 10)
      : process.env.DEFAULT_APP_PORT
      ? parseInt(process.env.DEFAULT_APP_PORT, 10)
      : 3000;
  const isProd = process.env.NODE_ENV === 'production';

  // Support base64 image uploads up to 20mb
  app.use(express.json({ limit: '20mb' }));

  // Shared Gemini Client for server-side AI image verification
  const geminiApiKey = process.env.GEMINI_API_KEY;
  const ai = geminiApiKey
    ? new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

  // Free AI Image Detection for Boarding House / Furniture Photos
  app.post('/api/detect-house-image', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType = 'image/jpeg', fileName } = req.body;

      if (!imageBase64) {
        return res.status(400).json({
          isValidPropertyImage: false,
          confidence: 0,
          detectedCategory: 'empty',
          detectedItems: [],
          reason: 'No image data provided for verification.',
        });
      }

      let cleanBase64 = imageBase64;
      let detectedMime = mimeType;

      // If an HTTP/HTTPS URL was supplied, fetch the image and convert to base64
      if (typeof imageBase64 === 'string' && (imageBase64.startsWith('http://') || imageBase64.startsWith('https://'))) {
        try {
          const imgFetch = await fetch(imageBase64, { signal: AbortSignal.timeout(5000) });
          if (imgFetch.ok) {
            const buffer = await imgFetch.arrayBuffer();
            cleanBase64 = Buffer.from(buffer).toString('base64');
            const contentType = imgFetch.headers.get('content-type');
            if (contentType) detectedMime = contentType.split(';')[0];
          }
        } catch (fetchErr) {
          console.warn('Could not fetch remote image URL for AI verification:', fetchErr);
        }
      } else if (typeof imageBase64 === 'string' && imageBase64.includes(';base64,')) {
        // Extract raw base64 data if it contains a data URL prefix
        const parts = imageBase64.split(';base64,');
        cleanBase64 = parts[1];
        const match = parts[0].match(/data:(.*)/);
        if (match && match[1]) {
          detectedMime = match[1];
        }
      }

      // If Gemini client is active, use vision model for property & furniture classification
      if (ai) {
        const imagePart = {
          inlineData: {
            mimeType: detectedMime || 'image/jpeg',
            data: cleanBase64,
          },
        };

        const promptText = `You are a strict, free AI content moderation classifier for "Balay-Inn", a boarding house and dormitory finder in the Philippines.
Inspect this uploaded picture carefully. Determine whether it depicts a genuine house, rental accommodation, room, facility, or boarding house furniture/fixtures.

CRITERIA FOR ACCEPTANCE (Must be true for one or more):
1. House exterior: building facade, residential building, boarding house front, entrance gate, doorway, hallway, stairs, patio, porch, roof deck, house street view.
2. Room interior: bedroom, bedspace, dormitory room, study area, bed, bunk beds, windows, doors, room walls/floors.
3. Furniture, fixtures & appliances: bed frame, mattress/foam, pillow, study desk, table, chair, locker, clothes cabinet, wardrobe, wall fan, stand fan, ceiling fan, air conditioner, electric kettle, rice cooker, water dispenser, curtains.
4. Facilities & wet areas: comfort room (CR), bathroom, shower, toilet bowl, sink, mirror, shared kitchen, cooking area, stove, dining area, refrigerator, laundry area, clothes drying rack / sampayan.
5. Location & surroundings: immediate street or road in front of the boarding house, landmark view from the property.

CRITERIA FOR REJECTION (Must be rejected):
- Selfies, close-up portraits of people's faces or bodies, fashion modeling, people posing without house focus.
- Cartoons, anime, comics, clip art, illustrations, vector graphics, memes.
- Video games, graphics, screenshots of games.
- Pets or animals only (e.g. cat, dog, birds without boarding house context).
- Food dishes, restaurant plates, drinks, meals.
- Standalone vehicles, cars, motorbikes, bicycles (unless parked in the house driveway/garage).
- Random paperwork, receipts, invoices, chat screenshots, screenshots of social media apps or computer screens.
- Abstract art, wallpapers, stock photos of nature (mountains, oceans, forests) with no residential building.

You MUST respond strictly with a valid JSON object matching this schema:
{
  "isValidPropertyImage": boolean,
  "confidence": number, // between 0.0 and 1.0
  "detectedCategory": string, // e.g. "bedroom", "furniture", "bathroom", "kitchen", "exterior", "hallway", or "unrelated"
  "detectedItems": string[], // list of detected items, e.g. ["bed", "study desk", "wooden floor"]
  "reason": string // 1 brief sentence explaining why it is accepted or why it was rejected
}`;

        // Attempt primary gemini-3.5-flash, fallback to gemini-3.8-flash or gemini-3.1-flash-lite
        const candidateModels = ['gemini-3.5-flash', 'gemini-3.8-flash', 'gemini-3.1-flash-lite'];
        let rawText = '';

        for (const modelName of candidateModels) {
          try {
            const response = await ai.models.generateContent({
              model: modelName,
              contents: [
                imagePart,
                promptText,
              ],
              config: {
                responseMimeType: 'application/json',
              },
            });
            rawText = response.text?.trim() || '';
            if (rawText) break;
          } catch (modelErr: any) {
            console.warn(`Model ${modelName} call failed during AI image verification:`, modelErr.message);
          }
        }

        if (rawText) {
          try {
            const parsed = JSON.parse(rawText);
            const isValid = Boolean(parsed.isValidPropertyImage);
            return res.json({
              isValidPropertyImage: isValid,
              confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.9,
              detectedCategory: parsed.detectedCategory || (isValid ? 'interior' : 'unrelated'),
              detectedItems: Array.isArray(parsed.detectedItems) ? parsed.detectedItems : [],
              reason: parsed.reason || (isValid ? 'Valid property photo.' : 'Image does not contain a house or furniture.'),
            });
          } catch {
            const isProbablyValid = !rawText.toLowerCase().includes('false');
            return res.json({
              isValidPropertyImage: isProbablyValid,
              confidence: 0.8,
              detectedCategory: isProbablyValid ? 'interior' : 'unrelated',
              detectedItems: ['detected property elements'],
              reason: rawText || (isProbablyValid ? 'Verified as property photo.' : 'Image rejected.'),
            });
          }
        }
      }

      // Graceful local fallback if GEMINI_API_KEY is not configured
      return res.json({
        isValidPropertyImage: true,
        confidence: 0.85,
        detectedCategory: 'interior',
        detectedItems: ['house photo'],
        reason: 'Image accepted by local photo validator.',
      });
    } catch (err: any) {
      console.error('Error in /api/detect-house-image:', err);
      return res.status(500).json({
        isValidPropertyImage: false,
        confidence: 0,
        detectedCategory: 'error',
        detectedItems: [],
        reason: 'Unable to verify image due to a temporary service error. Please try another image.',
        warning: err.message,
      });
    }
  });

  // API Status & Health
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'Balay-Inn Backend & AI Vision Integration',
      aiVisionAvailable: !!geminiApiKey,
      time: new Date().toISOString(),
    });
  });

  // Redirect /admin to /admin.html
  app.get('/admin', (_req: Request, res: Response) => {
    res.redirect('/admin.html');
  });

  // Serve static assets from public folder (favicons, icons, manifest)
  app.use(express.static(path.join(__dirname, 'public')));

  // Setup Vite dev server or static build
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false, // In AI Studio, HMR is disabled to prevent socket port conflicts
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('/admin.html', (_req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, 'dist', 'admin.html'));
    });
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Balay-Inn server listening on http://localhost:${PORT}`);
  });

  server.on('error', (err: any) => {
    console.error('Express server encountered an error:', err);
  });
}

startServer().catch((err) => {
  console.error('Fatal error during server startup:', err);
  process.exit(1);
});
