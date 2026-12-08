const canvas = document.getElementById('gl');
let scene = null;

// Build the 3D after the hero copy has painted. Importing Three.js and
// createScene() are main-thread work; starting them at page load pushed the
// hero reveal (and the LCP) out to three seconds on a cold load. The avatar
// itself is created once the scene is on screen.
export function startScene() {
  import('./scene.js')
    .then(({ createScene }) => {
      try {
        scene = createScene(canvas);
      } catch (error) {
        console.warn('Scene failed:', error);
      }
      if (!scene) document.documentElement.classList.add('no-webgl');
    })
    .catch((error) => {
      console.warn('Scene module failed:', error);
      document.documentElement.classList.add('no-webgl');
    });
}

export function getScene() {
  return scene;
}
