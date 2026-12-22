# Guardian scroll scene

Original project asset: `frontend/public/images/athena-guardian.png`.

Created with the built-in image-generation tool. Prompt: “Photorealistic classical Greek marble bust of Athena, draped robe, calm expression, acid-yellow translucent visor and shield emblem, ivory stone, dramatic soft studio lighting, portrait composition, transparent background, no text or watermark.” No reference-site image was copied.

The hero is a sticky scroll scene. Framer Motion maps local scroll progress to statue translation, rotation and scale, orbital line rotation, introductory copy fade-out, secondary copy reveal and a thin progress indicator. This is a layered image treatment, not a live 3D model. Smaller screens use less horizontal movement and larger touch targets. Reduced-motion preferences disable the pinned runway and scroll transforms.

## The Odyssey

The lab callout replaces the flask object with a second original statue, `frontend/public/images/odysseus-explorer.png`, generated using the built-in image tool. Prompt: “Classical marble bust of Odysseus, bearded voyager in a draped cloak and pilos cap, holding a compass; dark translucent visor with acid-yellow edge; warm ivory marble, soft studio light, transparent background, no text or watermark.”

The explorer has independent scroll-linked translation, tilt and scale on the yellow section, connecting Athena’s guardianship with Odysseus’s journey from trust to proof. Mobile composition stacks the copy above the artwork. Reduced-motion mode uses a static image.

## Modern authentication artwork

`frontend/public/images/odyssey-modern-lounge.png` is the image supplied by the user: a marble voyager wearing sunglasses with a yellow cup and laptop. It is used as the shared photographic background on desktop login/signup and as a small crop on mobile signup. The source image is preserved; CSS controls cropping and text overlays. No additional image generation was used for this treatment.

Authenticated workspace pages use a completely neutral dark/white palette. Public and authentication pages retain the softer citron identity.
