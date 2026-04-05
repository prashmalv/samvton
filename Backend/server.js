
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
            const femaleProportions = `This is delicate female jewelry for a woman. Size everything proportionally and realistically: earring hoop diameter 22-25mm (small hoop), pendant total width 12-15mm (thumbnail size), ring fitting snugly on ONE finger only with adjacent fingers clearly visible. All pieces must look life-size — small and delicate, NOT enlarged or exaggerated.`;

            let jewelleryPlacement = '';
            if (jewellery_type === 'ring') {
                jewelleryPlacement = `Virtual try-on — female ring: Place the ring from the reference image on the person's LEFT HAND RING FINGER (4th finger) ONLY. The ring must be SMALL — fitting snugly around just that one finger with the 3rd finger (middle) and 5th finger (pinky) clearly visible and completely unobstructed on either side. Ring diameter approximately 16mm (adult woman's ring finger size). The ring band must NOT overlap, cover, or hide any adjacent finger. CRITICAL design fidelity — reproduce exactly from reference: silver/white gold smooth band with a small rose gold interlocking knot or bow detail at the top center of the band. "ZOYA" engraving must remain ON the band itself, NOT floating off. Do NOT enlarge the ring. Do NOT widen the band. Do NOT cover neighboring fingers.`;
                negativePrompt += `, ring on wrist, ring spanning two fingers, ring between two fingers, ring on multiple fingers, oversized ring, enlarged ring, ring hiding adjacent fingers, ring covering pinky, ring covering middle finger, plain band, logo floating off ring, engraving on adjacent finger, wide ring band, large ring, ring too big`;
            } else if (jewellery_type === 'bangle') {
                jewelleryPlacement = `Place the EXACT bangle from the reference image loosely around the person's WRIST only. Delicate female proportions — thin bangle fitting an adult woman's wrist. Do NOT enlarge. NOT on fingers, NOT on neck. Keep exact design and details from reference.`;
                negativePrompt += `, bangle on finger, bangle on neck, ring on wrist, oversized bangle, enlarged bangle, thick bangle`;
            } else if (jewellery_type === 'earring') {
                jewelleryPlacement = `IMPORTANT: The reference image shows ONE earring photographed from TWO different angles — the LEFT side of the reference shows the front-facing view, the RIGHT side shows the side/profile view of the SAME single earring. This is ONE earring design, not two different earrings. Place ONE earring on the LEFT earlobe and ONE earring on the RIGHT earlobe. Each earring is a small circular hoop (approximately 22-25mm diameter) in yellow gold and rose gold two-tone, where the two metal bands twist and cross at the center front with a small pear-shaped diamond at the crossing point. Reproduce this EXACT design — hoop shape, two-tone gold crossover, small center diamond — on BOTH earlobes individually. Do NOT combine both reference views into one large earring. Do NOT merge the front-view and side-view into a single piece. Size: small hoop, realistic for a woman's earlobe. NOT enlarged.`;
                negativePrompt += `, earring on neck, earring on hand, oversized earring, enlarged earring, combined earring views, merged earring, earring too big, different earring style, wrong earring design, single large earring, earring redesigned, earring larger than 25mm`;
            } else if (jewellery_type === 'necklace') {
                jewelleryPlacement = `Place the EXACT necklace from the reference image around the person's NECK. Thin rose gold cable chain draped naturally along the collarbone. PENDANT — very small and delicate, approximately 12-15mm total width in real scale (thumbnail size). The pendant is a tri-tone twisted design (rose gold, yellow gold bands) with pave diamonds set along the bands. CRITICAL gem position: The central solitaire diamond MUST remain at the geometric CENTER/INTERSECTION of the twisted bands — exactly where the bands cross at the middle of the pendant. The diamond must NOT slide to the bottom or top of the pendant. Pendant hangs centered on upper chest just below the collarbone. Do NOT enlarge the pendant. Do NOT move the diamond from the center crossing point.`;
                negativePrompt += `, necklace on wrist, necklace on finger, oversized pendant, enlarged pendant, big pendant, large pendant, pendant too big, pendant covering chest, diamond at bottom of pendant, diamond misplaced, diamond moved, solitaire at bottom, gem repositioned, heavy pendant, chunky pendant`;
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