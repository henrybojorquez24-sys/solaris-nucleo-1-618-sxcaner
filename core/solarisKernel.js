/**
 * Re-exporta el servicio maestro Núcleo Solaris 1.618 desde /src/core/solarisKernel.js
 * para mantener compatibilidad con cualquier importación en /core.
 */
export * from '../src/core/solarisKernel.js';
export { default } from '../src/core/solarisKernel.js';
