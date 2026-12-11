/*
  How to pick exact hotspot coordinates with Dev Mode:
  1. Open the page with ?dev=1 at the end of the URL (for example: http://localhost:5173/?dev=1)
  2. Scroll to a shoe, rotate/zoom to frame the detail, and click directly on the shoe part
  3. Copy the local-space position, cameraPosition, and cameraTarget from the on-screen panel or console into this config
*/

export const HOTSPOTS = {
  jordan1: [
    {
      id: 'aj1-wings',
      title: 'Wings logo (ankle collar)',
      description:
        "The Wings logo debuted on this shoe, symbolising Jordan's flight and giving the line its first signature mark.",
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.551, y: 0.196, z: 0.26 },
      cameraPosition: { x: 1.371, y: 0.546, z: 4.039 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
    {
      id: 'aj1-upper',
      title: 'Leather upper',
      description:
        'A high-top leather build with strong ankle support, made for performance while standing out with bold colour blocking.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.15, y: 0.08, z: 0.32 },
      cameraPosition: { x: 0.25, y: 0.3, z: 2.1 },
      cameraTarget: { x: 0.1, y: 0.06, z: 0.0 },
    },
    {
      id: 'aj1-heel',
      title: 'Heel (Air-Sole unit)',
      description:
        "Nike Air cushioning sits hidden inside the heel, bringing the brand's signature technology to Jordan's first shoe.",
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: -0.68, y: -0.34, z: 0.22 },
      cameraPosition: { x: -1.15, y: -0.1, z: 1.8 },
      cameraTarget: { x: -0.65, y: -0.3, z: 0.05 },
    },
  ],

  jordan3: [
    {
      id: 'aj3-air',
      title: 'Visible Air unit (heel)',
      description:
        'The first Jordan with visible Air, letting fans see the cushioning technology for the first time.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.474, y: -0.399, z: 0.228 },
      cameraPosition: { x: 1.431, y: 0.546, z: 4.018 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
    {
      id: 'aj3-elephant',
      title: 'Elephant print (toe and heel)',
      description:
        'This textured overlay became one of the most recognisable design details in sneaker history.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.719, y: -0.116, z: 0.22 },
      cameraPosition: { x: 2.043, y: 0.546, z: 3.744 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
    {
      id: 'aj3-jumpman',
      title: 'Jumpman logo (tongue)',
      description:
        "The Jumpman made its debut here, and it became the brand's lasting symbol.",
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.176, y: 0.347, z: -0.002 },
      cameraPosition: { x: -3.862, y: 0.546, z: 1.81 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
  ],

  jordan4: [
    {
      id: 'aj4-mesh',
      title: 'Mesh panels',
      description:
        'Breathable netting made the shoe lighter and cooler, unusual for basketball shoes at the time.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.02, y: 0.02, z: 0.33 },
      cameraPosition: { x: 0.1, y: 0.2, z: 1.85 },
      cameraTarget: { x: 0.02, y: 0.02, z: 0.1 },
    },
    {
      id: 'aj4-wings',
      title: 'Wing lace supports (sides)',
      description:
        'These plastic wings let the laces be adjusted for a more customised, secure fit.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: -0.294, y: -0.109, z: 0.179 },
      cameraPosition: { x: -0.113, y: 0.546, z: 4.264 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
    {
      id: 'aj4-air',
      title: 'Heel Air unit',
      description:
        'A visible Air window in the heel kept the technology on display.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.436, y: -0.465, z: 0.232 },
      cameraPosition: { x: -0.198, y: 0.546, z: 4.261 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
  ],

  jordan5: [
    {
      id: 'aj5-sharktooth',
      title: 'Shark-tooth midsole',
      description:
        'The jagged design was inspired by the nose art on WWII fighter planes.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: -0.029, y: -0.445, z: 0.344 },
      cameraPosition: { x: -0.386, y: 0.546, z: 4.248 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
    {
      id: 'aj5-tongue',
      title: 'Reflective tongue',
      description:
        "A shiny tongue that catches the light, adding to the shoe's bold, aggressive look.",
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.169, y: 0.413, z: -0.04 },
      cameraPosition: { x: -3.041, y: 0.546, z: 2.991 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
    {
      id: 'aj5-outsole',
      title: 'Translucent outsole',
      description:
        'A clear sole let the shoe look lighter and showed off the details beneath your feet.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.35, y: -0.52, z: 0.26 },
      cameraPosition: { x: 0.7, y: -0.55, z: 1.85 },
      cameraTarget: { x: 0.3, y: -0.45, z: 0.05 },
    },
  ],

  jordan6: [
    {
      id: 'aj6-pulltab',
      title: 'Heel pull tab',
      description:
        'A functional tab that makes the shoe easy to put on, and an unmistakable part of the design.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.853, y: 0.255, z: -0.05 },
      cameraPosition: { x: 4.099, y: 0.544, z: -1.181 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
    {
      id: 'aj6-air',
      title: 'Heel Air unit',
      description:
        'A visible Air window in the heel provided cushioning and kept the technology on display.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.535, y: -0.499, z: 0.105 },
      cameraPosition: { x: 0.054, y: 0.547, z: 4.265 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
    {
      id: 'aj6-tongue',
      title: 'Tongue',
      description:
        'The distinctive tongue design set the 6 apart from earlier models.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.078, y: 0.276, z: 0.001 },
      cameraPosition: { x: -2.635, y: 0.546, z: 3.354 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
  ],

  jordan11: [
    {
      id: 'aj11-patent',
      title: 'Patent leather mudguard',
      description:
        'The glossy finish gave a basketball shoe an unexpectedly formal look.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.36, y: -0.22, z: 0.32 },
      cameraPosition: { x: 0.6, y: 0.05, z: 1.9 },
      cameraTarget: { x: 0.3, y: -0.2, z: 0.08 },
    },
    {
      id: 'aj11-carbon',
      title: 'Carbon fibre plate',
      description:
        'A lightweight plate in the midsole provided support and stability.',
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.229, y: -0.001, z: 0.223 },
      cameraPosition: { x: -0.511, y: 0.546, z: 4.235 },
      cameraTarget: { x: 0, y: 0, z: 0 },
    },
    {
      id: 'aj11-outsole',
      title: 'Translucent outsole',
      description:
        "A clear sole lined up with the shoe's sleek, premium look.",
      // PLACEHOLDER COORDINATES — refine with ?dev=1
      position: { x: 0.42, y: -0.48, z: 0.28 },
      cameraPosition: { x: 0.8, y: -0.5, z: 1.85 },
      cameraTarget: { x: 0.35, y: -0.44, z: 0.05 },
    },
  ],
};
