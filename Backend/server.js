
require('dotenv').config()
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cloudinary = require('cloudinary').v2; // <--- YE MISSING THA

const app = express();
const port = process.env.PORT || 8000;

app.use(cors({
    origin: '*', // Sabhi origins allow karein (development ke liye easy hai)
    methods: ['GET', 'POST'],
    credentials: true
}));
// Body limit 50mb for high-res images
app.use(express.json({ limit: '50mb' }));

// Cloudinary Setup
// Cloudinary Setup ab process.env use karega
cloudinary.config({ 
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
  api_key: process.env.CLOUDINARY_API_KEY, 
  api_secret: process.env.CLOUDINARY_API_SECRET 
});

// 1. Proxy Endpoint: External image ko base64 banane ke liye
app.get('/api/proxy-image', async (req, res) => {
    const imageUrl = req.query.url;
    if (!imageUrl) return res.status(400).json({ error: 'URL missing' });

    try {
        const response = await axios.get(imageUrl, { responseType: 'arraybuffer' });
        const buffer = Buffer.from(response.data);
        const base64 = buffer.toString('base64');
        const contentType = response.headers['content-type'] || 'image/jpeg';
        
        res.json({ base64: `data:${contentType};base64,${base64}` });
    } catch (error) {
        res.status(500).json({ error: 'Image fetch failed', details: error.message });
    }
});



// app.post('/api/try-on', async (req, res) => {
//     const { model_photo, clothing_photo, attire } = req.body;
//     const API_KEY = process.env.THE_NEW_BLACK_API_KEY || '21H3KYWLGV3AAAG2TQKK15J5OENO1Q';

//     if (!model_photo || !clothing_photo) {
//         return res.status(400).json({ error: "Missing images. Please upload both photos." });
//     }

//     try {
//         console.log("1. Starting Parallel Uploads...");

//         // Ensure strings are valid before calling startsWith
//         const modelImg = String(model_photo).startsWith('data:') ? model_photo : `data:image/jpeg;base64,${model_photo}`;
//         const clothingImg = String(clothing_photo).startsWith('data:') ? clothing_photo : `data:image/jpeg;base64,${clothing_photo}`;

//         // Strategy: Dono uploads ko ek saath start karna (Time saving)
//         const [modelRes, clothingRes] = await Promise.all([
//             cloudinary.uploader.upload(modelImg, { 
//                 folder: "vto/users",
//                 transformation: [{ width: 1024, crop: "limit" }] // Size optimization
//             }),
//             cloudinary.uploader.upload(clothingImg, { 
//                 folder: "vto/assets",
//                 transformation: [{ width: 1024, crop: "limit" }]
//             })
//         ]);

//         console.log("2. Generating AI Prompt for:", attire);

//         // Advanced Prompt Engineering: AI ko outfit aur jewellery balance samjhane ke liye
// customPrompt = `A high-quality professional close-up portrait. The person is perfectly wearing luxury jewellery. 
//                 Ensure the earrings are precisely attached to the earlobes and the necklace is naturally draped around the neck contour. 
//                 Highly detailed gems, realistic shadows on skin, 8k resolution, professional studio lighting.`;  
                      
//         if (attire === 'Saree') {
//             customPrompt = `A high-fashion portrait of a person wearing an elegant designer Silk Saree, beautifully draped, wearing ${customPrompt.toLowerCase()}, heritage Indian style, cinematic lighting.`;
//         } else if (attire === 'Business Formal') {
//             customPrompt = `A professional editorial photo of a person wearing a sharp business suit with a blazer, styled with premium jewellery, corporate luxury aesthetic, studio lighting.`;
//         } else if (attire === 'Business Casual') {
//             customPrompt = `A person wearing a smart-casual modern outfit, a minimalist blouse and trousers, adorned with luxury jewellery, soft natural lifestyle lighting.`;
//         } else {
//             // Default Case: Agar "Original Photo" ya kuch aur ho
// // Default Case: Jab user apni original photo pe jewellery try kare
// customPrompt = `A professional photo of a person wearing high-end jewellery, dressed in ${attire || 'luxury outfit'}. High quality, realistic.`;        }

//         console.log("3. Calling AI API...");

//         const apiResponse = await axios.post(
//             `https://thenewblack.ai/api/1.1/wf/vto_stream?api_key=${API_KEY}`,
//             {
//                 model_photo: modelRes.secure_url,
//                 clothing_photo: clothingRes.secure_url,
//                 prompt: customPrompt,
//                 ratio: 'auto'
//             },
//             { timeout: 90000 } // Extended timeout (AI sometimes takes 40-50s)
//         );

//         console.log("4. Success! AI Generated Result.");

//         // console.log(apiResponse , "klknkn")

//         // Safe Response handling: Check karein ki data kis format mein hai
//         const result = apiResponse.data;
//         res.json(result);

//     } catch (error) {
//         console.error("--- DETAILED ATELIER ERROR ---");
        
//         // Agar AI API ne specific error bheiha ho (e.g. invalid photo)
//         const errorDetail = error.response ? error.response.data : error.message;
//         console.error(errorDetail);
        
//         res.status(500).json({ 
//             error: "The AI Atelier is currently busy or the image was incompatible.", 
//             details: errorDetail 
//         });
//     }
// });

app.post('/api/try-on', async (req, res) => {
    const { model_photo, clothing_photo, attire, jewellery_type } = req.body; // Added jewellery_type
    const API_KEY = process.env.THE_NEW_BLACK_API_KEY || '21H3KYWLGV3AAAG2TQKK15J5OENO1Q';

    if (!model_photo || !clothing_photo) {
        return res.status(400).json({ error: "Missing images. Please upload both photos." });
    }

    try {
        console.log("1. Starting Parallel Uploads...");

        const modelImg = String(model_photo).startsWith('data:') ? model_photo : `data:image/jpeg;base64,${model_photo}`;
        const clothingImg = String(clothing_photo).startsWith('data:') ? clothing_photo : `data:image/jpeg;base64,${clothing_photo}`;

        const [modelRes, clothingRes] = await Promise.all([
            cloudinary.uploader.upload(modelImg, { 
                folder: "vto/users",
                transformation: [{ width: 1024, crop: "limit" }]
            }),
            cloudinary.uploader.upload(clothingImg, { 
                folder: "vto/assets",
                transformation: [{ width: 1024, crop: "limit" }]
            })
        ]);

        console.log("2. Generating AI Prompt for:", jewellery_type || attire);

        // Jewellery placement instruction based on type
        let jewelleryPlacement = '';
        if (jewellery_type === 'ring') {
            jewelleryPlacement = `Virtual try-on: Place the ring from the reference image on the person's LEFT HAND RING FINGER (4th finger) ONLY. The ring band wraps completely around that ONE single finger — it is NOT between two fingers, NOT spanning two fingers, NOT resting on top of two fingers. Only ONE finger goes through the ring band. CRITICAL — preserve 100% design fidelity: EXACT band shape, EXACT interlocking or twisted pattern, EXACT two-tone metal colors, EXACT proportions and thickness. Do NOT simplify, do NOT replace with a plain band, do NOT change the pattern or colors.`;
        } else if (jewellery_type === 'bangle') {
            jewelleryPlacement = `Place the EXACT bangle from the reference image loosely around the person's WRIST only. NOT on fingers, NOT on neck. Keep exact design and details from reference.`;
        } else if (jewellery_type === 'earring') {
            jewelleryPlacement = `Place the EXACT earrings from the reference image on the person's EARLOBES only. One earring per ear, hanging naturally from the earlobe. Earrings MUST be small and proportional — sized exactly as in the reference image, no larger than a real earring worn on an earlobe. NOT oversized, NOT enlarged. NOT on neck or hands. Keep exact design, color and details from reference.`;
        } else if (jewellery_type === 'necklace') {
            jewelleryPlacement = `Place the EXACT necklace from the reference image around the person's NECK. Chain draped naturally along the collarbone. Pendant MUST be small and proportional — sized to match the reference image exactly, no larger than 3-4 cm in real scale. Pendant centered on upper chest. NOT oversized, NOT enlarged, NOT distorted. NOT on wrists or fingers. Keep exact design, proportions and details from reference.`;
        } else {
            jewelleryPlacement = `Place the EXACT jewelry from the reference image on the person in the correct anatomical position. Keep exact design and details from reference.`;
        }

        // Negative prompt
        let negativePrompt = `different jewelry design, altered design, wrong color, wrong shape, different style`;
        if (jewellery_type === 'ring') {
            negativePrompt += `, ring on wrist, ring spanning two fingers, ring between two fingers, ring on multiple fingers, oversized ring, bangle on hand, plain band, simple band, different ring design, changed ring shape, wrong ring pattern, single color ring, altered ring design, ring without pattern, simplified ring`;
        } else if (jewellery_type === 'bangle') {
            negativePrompt += `, bangle on finger, bangle on neck, ring on wrist, finger ring`;
        } else if (jewellery_type === 'earring') {
            negativePrompt += `, earring on neck, earring on hand, wrong ear placement, oversized earring, enlarged earring, earring too big, distorted earring size`;
        } else if (jewellery_type === 'necklace') {
            negativePrompt += `, necklace on wrist, necklace on finger, wrong neck placement, oversized pendant, enlarged pendant, distorted pendant, pendant too big, pendant covering chest`;
        }

        // Outfit transformation instruction
        let outfitTransform = '';
        if (attire === 'Bridal Saree') {
            outfitTransform = `CHANGE the person's outfit to a luxurious Indian bridal saree — richly embroidered with gold zari work, deep jewel tones (red, maroon or royal blue), traditional bridal draping, full bridal styling. Heritage Indian aesthetic, cinematic lighting.`;
        } else if (attire === 'Modern Evening') {
            outfitTransform = `CHANGE the person's outfit to a sophisticated modern evening gown — elegant silhouette, contemporary high-fashion styling, soft glamorous lighting, luxury editorial look.`;
        } else if (attire === 'Formal Silk') {
            outfitTransform = `CHANGE the person's outfit to a refined formal silk ensemble — an elegant silk saree or silk suit in muted luxury tones (ivory, champagne or deep navy), sophisticated corporate-luxury aesthetic, professional studio lighting.`;
        } else {
            outfitTransform = `Keep the person's EXACT original outfit and clothing unchanged.`;
        }

        const customPrompt = `${outfitTransform} ${jewelleryPlacement} All jewelry must be life-size and proportional — exactly as it would appear worn in real life, not oversized or enlarged. Maintain the person's exact face and skin. Photorealistic, 8k resolution, professional studio lighting.`;

        console.log("3. Calling AI API...");
        console.log("Final Prompt:", customPrompt);

        const apiResponse = await axios.post(
            `https://thenewblack.ai/api/1.1/wf/vto_stream?api_key=${API_KEY}`,
            {
                model_photo: modelRes.secure_url,
                clothing_photo: clothingRes.secure_url,
                prompt: customPrompt,
// ✅ FIX - Single line string
                ratio: 'auto',
                negative_prompt: negativePrompt,
            },
            { timeout: 90000 }
        );

        console.log("4. Success! AI Generated Result.");

        const result = apiResponse.data;
        res.json(result);

    } catch (error) {
        console.error("--- DETAILED ATELIER ERROR ---");
        const errorDetail = error.response ? error.response.data : error.message;
        console.error(errorDetail);
        
        res.status(500).json({ 
            error: "The AI Atelier is currently busy or the image was incompatible.", 
            details: errorDetail 
        });
    }
});
app.listen(port, () => console.log(`🚀 Server running at http://localhost:${port}`));