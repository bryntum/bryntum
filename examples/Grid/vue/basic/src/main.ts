import { createApp } from 'vue';
import App from './App.vue';
import ColorRenderer from './components/ColorRenderer.vue';

// Core and Enterprise tiers: register your license key before the first Bryntum component is created.
// The Community tier needs no key. See the Licensing guide.
// (globalThis.bryntum ??= {}).licenseKey = 'your-license-key';

createApp(App)
    // The Color column renderer refers to the component by name
    .component('ColorRenderer', ColorRenderer)
    .mount('#app');
