// Wraps the walkthrough with the Tweaks panel (motion editor gate).
const { useTweaks, TweaksPanel, TweakSection, TweakToggle } = window;
window.EncoreWalkthroughApp = function EncoreWalkthroughApp() {
  const [t, setTweak] = useTweaks(window.TWEAK_DEFAULTS);
  const W = window.EncoreWalkthrough;
  return <div style={{ width: '100%' }}>
    <W />
    <TweaksPanel>
      <TweakSection label="Timeline" />
      <TweakToggle label="Motion editor" value={t.motionEditor} onChange={(v) => setTweak('motionEditor', v)} />
    </TweaksPanel>
  </div>;
};
