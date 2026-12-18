import { SolarisScanReport, SolarisScanType } from '../types';

export const PHI: number;
export const BITS_MATRIX: number;

export interface KernelTelemetry {
  estado: string;
  frecuencia: number;
  matrizBits: string;
  semillaOrigen: number;
  seguridadH2O: string;
  coordenadasInmortales: number;
  hashValidacion: string;
  ultimoPulso: number;
  autor: string;
  ecosistema: string;
  version: string;
  phi: number;
  isDemo?: boolean;
}

export class NucleoSolaris1618 {
  estado: string;
  frecuencia: number;
  matrizBits: Uint8Array;
  semillaOrigen: number;
  seguridadH2O: boolean;
  coordenadasInmortales: number;
  autor: string;
  ecosistema: string;
  version: string;
  ultimoPulso: number;
  hashValidacion: string;
  fechaActivacion: string;
  historialEscaneos: SolarisScanReport[];

  captarEnergia(potenciaEntrada?: number): number;
  activar(): Record<string, unknown>;
  ejecutarCicloVigilancia(): {
    pulso: number;
    aislamientoH2O: string;
    frecuencia: number;
    estado: string;
    timestamp: string;
    isDemo?: boolean;
  };
  obtenerTelemetria(): KernelTelemetry;
  gestionarEscaneo(payload: {
    content: string;
    scanType?: SolarisScanType | string;
    jurisdiction?: 'MX' | 'INTL' | string;
  }): Promise<SolarisScanReport>;
}

export const solarisKernelService: NucleoSolaris1618;
export default solarisKernelService;
