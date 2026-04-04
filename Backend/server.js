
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
    const { model_photo, clothing_photo, attire, jewellery_type, outfit_only } = req.body;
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

        console.log("2. Generating AI Prompt for:", jewellery_type || attire, "| outfit_only:", outfit_only);

        let customPrompt = '';
        let negativePrompt = `different jewelry design, altered design, wrong color, wrong shape, different style, enlarged jewelry, oversized jewelry`;

        if (outfit_only && attire && attire !== 'Original Photo') {
            // --- OUTFIT-ONLY MODE: jewelry already placed in model_photo, just change clothes ---
            let outfitInstruction = '';
            if (attire === 'Bridal Saree') {
                outfitInstruction = `Change the person's clothing ONLY to a luxurious Indian bridal saree — richly embroidered with gold zari work, deep jewel tones (red, maroon, or royal blue), traditional bridal draping. Heritage Indian aesthetic, cinematic lighting.`;
            } else if (attire === 'Modern Evening') {
                outfitInstruction = `Change the person's clothing ONLY to a sophisticated modern evening gown — elegant silhouette, contemporary high-fashion styling, soft glamorous lighting.`;
            } else if (attire === 'Formal Silk') {
                outfitInstruction = `Change the person's clothing ONLY to a refined formal silk ensemble — silk saree or silk suit in muted luxury tones (ivory, champagne, or deep navy), professional studio lighting.`;
            }
            customPrompt = `${outfitInstruction} CRITICAL — DO NOT touch the jewelry: The earrings, necklace, ring, or any other jewelry already visible on the person in the model photo must remain EXACTLY as they are — same position, same size, same design, same shape, unchanged. Only the clothing/outfit changes. Do NOT reposition, resize, or alter any jewelry piece. Maintain the person's exact face, skin tone, and features. Photorealistic, 8k resolution, professional studio lighting.`;
            negativePrompt += `, jewelry repositioned, jewelry moved, jewelry changed, jewelry resized, jewelry altered, different jewelry, missing jewelry, new jewelry placement`;

        } else {
            // --- NORMAL JEWELRY PLACEMENT MODE ---

            // Female body reference sizing (used across all types)
            const femaleProportions = `This is delicate female jewelry. Size it proportionally for a woman's body: earrings no taller than 20-25mm from the earlobe, pendant no larger than 10-12mm in diameter, ring band 2-3mm wide fitting snugly around one finger.`;

            let jewelleryPlacement = '';
            if (jewellery_type === 'ring') {
                jewelleryPlacement = `Virtual try-on — female ring: Place the ring from the reference image on the person's LEFT HAND RING FINGER (4th finger) ONLY. The ring band wraps snugly around ONLY that one finger, proportional to an adult woman's finger (ring band approximately 2-3mm wide, ring diameter ~17mm). CRITICAL design fidelity — reproduce 100% from reference: EXACT band shape, EXACT twisted or interlocking pattern, EXACT two-tone metal colors, EXACT proportions. Any engraving, text, or brand logo MUST remain on the ring band itself — do NOT let text or logo float off the ring or appear on an adjacent finger. Do NOT enlarge. Do NOT simplify. Do NOT change the pattern or colors.`;
                negativePrompt += `, ring on wrist, ring spanning two fingers, ring between two fingers, ring on multiple fingers, oversized ring, enlarged ring, plain band, simple band, different ring design, changed ring shape, single color ring, logo floating off ring, text on wrong finger, floating text, engraving on adjacent finger, wide ring band, large ring`;
            } else if (jewellery_type === 'bangle') {
                jewelleryPlacement = `Place the EXACT bangle from the reference image loosely around the person's WRIST only. Delicate female proportions — thin bangle fitting an adult woman's wrist. Do NOT enlarge. NOT on fingers, NOT on neck. Keep exact design and details from reference.`;
                negativePrompt += `, bangle on finger, bangle on neck, ring on wrist, oversized bangle, enlarged bangle, thick bangle`;
            } else if (jewellery_type === 'earring') {
                jewelleryPlacement = `Place the EXACT earrings from the reference image on the person's EARLOBES — one earring per ear, attached at the earlobe. CRITICAL design fidelity: Reproduce the earring 100% faithfully from the reference — if it is a hoop, keep the exact hoop silhouette; if it has a twisted crossover or figure-8 design, keep that exact shape; same metal color (rose gold, yellow gold, etc.), same diamond or gem positions, same overall silhouette. Do NOT reinvent, reimagine, or change the earring design in any way. Size: proportional for a woman's earlobe — no taller than 20-25mm from earlobe, small and delicate. NOT enlarged. NOT on neck or hands.`;
                negativePrompt += `, earring on neck, earring on hand, wrong ear placement, oversized earring, enlarged earring, earring too big, different earring style, changed earring shape, wrong earring design, reinvented earring, different hoop shape, wrong silhouette, earring redesigned`;
            } else if (jewellery_type === 'necklace') {
                jewelleryPlacement = `Place the EXACT necklace from the reference image around the person's NECK. Chain draped naturally along the collarbone. PENDANT SIZE IS CRITICAL: The pendant must be very small and delicate — no larger than 10-12mm in real scale (approximately the size of a small coin or fingernail). Reproduce the pendant's exact shape, design, and proportions from the reference image — do NOT enlarge, do NOT inflate, do NOT make it bigger than it appears in the reference. The pendant sits centered on the upper chest just below the collarbone. Chain must be thin and delicate as in the reference. NOT on wrists or fingers. Preserve exact chain style, pendant shape, gem details, and all design elements from reference as-is.`;
                negativePrompt += `, necklace on wrist, necklace on finger, oversized pendant, enlarged pendant, big pendant, large pendant, distorted pendant, pendant too big, pendant covering chest, heavy pendant, chunky pendant, pendant larger than reference, inflated pendant`;
            } else {
                jewelleryPlacement = `Place the EXACT jewelry from the reference image on the person in the correct anatomical position. Same small, delicate size as in reference — do NOT enlarge. Keep exact design and details from reference.`;
            }

            // Outfit transformation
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

            customPrompt = `${outfitTransform} ${jewelleryPlacement} ${femaleProportions} IMPORTANT: All jewelry must be reproduced at the EXACT same small, delicate size as shown in the reference image — life-size as it would appear worn in real life. Do NOT enlarge, scale up, or exaggerate any jewelry piece. Maintain the person's exact face, skin tone, and features unchanged. Photorealistic, 8k resolution, professional studio lighting.`;
        }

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