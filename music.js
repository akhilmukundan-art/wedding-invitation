(() => {
  const audio = document.getElementById('background-music');
  const toggle = document.querySelector('.music-toggle');
  if (!audio || !toggle) return;

  let manuallyPaused = false;
  let playPending = false;
  let unavailable = false;

  function updateControl() {
    const playing = !audio.paused;
    const label = unavailable ? 'Background music unavailable' : playing ? 'Pause background music' : 'Play background music';
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('aria-pressed', String(playing));
    toggle.title = label;
    toggle.classList.toggle('is-playing', playing);
    toggle.disabled = unavailable;
  }

  function removeFirstInteraction() {
    document.removeEventListener('pointerdown', onFirstInteraction, true);
    document.removeEventListener('touchstart', onFirstInteraction, true);
    document.removeEventListener('keydown', onFirstInteraction, true);
  }

  async function tryPlay() {
    if (manuallyPaused || unavailable || playPending || !audio.paused) return;
    playPending = true;
    try {
      await audio.play();
      removeFirstInteraction();
    } catch {
      // Browsers may reject audible autoplay until a user gesture.
    } finally {
      playPending = false;
      updateControl();
    }
  }

  function onFirstInteraction(event) {
    if (event.target === toggle || toggle.contains(event.target)) return;
    if (playPending) return;
    removeFirstInteraction();
    void tryPlay();
  }

  toggle.addEventListener('click', () => {
    removeFirstInteraction();
    if (audio.paused) {
      manuallyPaused = false;
      void tryPlay();
    } else {
      manuallyPaused = true;
      audio.pause();
    }
    updateControl();
  });
  audio.addEventListener('play', updateControl);
  audio.addEventListener('pause', updateControl);
  audio.addEventListener('error', () => {
    unavailable = true;
    removeFirstInteraction();
    updateControl();
  });

  document.addEventListener('pointerdown', onFirstInteraction, true);
  document.addEventListener('touchstart', onFirstInteraction, true);
  document.addEventListener('keydown', onFirstInteraction, true);
  updateControl();
  void tryPlay();
})();
