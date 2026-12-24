import { UserError } from "../home.ts";
import type { Kind, Row, Window } from "../telemetry/port.ts";

export type Why = "plan" | "permiso" | "plan o permiso" | "muestreo" | "retención" | "error temporal" | "presupuesto" | "cambio de esquema" | "límite de la fuente" | "header ausente" | "sin dato";
export type Gap = { what: string; why: Why; detail: string; alternative?: string };
export const gapLines = (gaps: Gap[]) => gaps.map((g) => `${g.what}: ${g.why}. ${g.detail}${g.alternative ? `. Se usó ${g.alternative}` : ""}`);
export type Zone = { name: string; id: string; hosts?: string[]; services?: string[] };
export type NetworkParam = "host" | "route" | "ip" | "client" | "action" | "ray" | "by";
export type NetworkQuery = Window & Partial<Record<NetworkParam, string>> & { base?: Window; services?: string[]; zone?: string };
export type NetworkResult = { rows: Row[]; gaps: Gap[]; sampled: number; cached: boolean };
type Operation = { about: string; read: string; limits: string; needs?: NetworkParam[]; accepts?: NetworkParam[]; compares?: boolean; columns: Record<string, Kind> };

export class NetworkError extends UserError {
  why: Why;
  constructor(why: Why, message: string) {
    super(message);
    this.why = why;
  }
}

const define = <T extends Record<string, Operation>>(operations: T) => operations;

export const networkOperations = define({
  traffic: { about: "Peticiones de clientes en el borde, cada 5 minutos, frente a la línea base.", read: "Un pico frente a la base es una anomalía; no dice si se bloqueó.", limits: "Es una estimación si hay muestreo.", accepts: ["host", "route"], compares: true, columns: { zone: "exact", time: "time", total: "number", base: "number", sample: "number" } },
  outcomes: { about: "Qué hizo el borde con las peticiones: acción y producto de seguridad. Sin acción, siguió su camino.", read: "Compara lo bloqueado con lo que pasó. Lo bloqueado no aparece en la telemetría de los servicios.", limits: "Solo cuenta la regla que terminó la petición.", accepts: ["host", "route", "ip", "client"], compares: true, columns: { zone: "exact", action: "exact", source: "exact", total: "number", base: "number", sample: "number" } },
  statuses: { about: "Códigos que respondió el borde y, si está disponible, los del origen.", read: "Un código del origen indica que la petición llegó. 0 o vacío no lo prueba: puede ser caché o bloqueo.", limits: "El código del origen puede no estar disponible.", accepts: ["host", "route", "ip", "client"], compares: true, columns: { zone: "exact", edge: "exact", origin: "exact", total: "number", base: "number", sample: "number" } },
  top: { about: "Los valores con más peticiones. --by lleva ip, asn, country, host, route o client.", read: "Pocos valores con mucho volumen señalan al atacante; muchos con poco, un ataque repartido.", limits: "Un NAT puede juntar a muchas personas en una IP.", needs: ["by"], accepts: ["host", "route", "ip", "client", "action"], compares: true, columns: { zone: "exact", value: "text", total: "number", base: "number", sample: "number" } },
  "events-summary": { about: "Eventos de seguridad por acción, producto y regla. Si la zona no lo ofrece, usa una muestra.", read: "Bloqueos en rutas legítimas apuntan a un falso positivo.", limits: "Un evento no es una petición: una sola puede generar varios.", accepts: ["host", "route", "ip", "client", "action"], columns: { zone: "exact", action: "exact", source: "exact", rule: "exact", total: "number", sample: "number" } },
  events: { about: "Muestra de los últimos eventos de seguridad.", read: "Sirve para ver ejemplos y Ray ID, no para dar volúmenes.", limits: "Es una muestra de hasta 100. La ruta y el cliente los escribe quien ataca.", accepts: ["host", "route", "ip", "client", "action"], columns: { zone: "exact", time: "time", action: "exact", source: "exact", rule: "exact", ip: "text", asn: "exact", country: "exact", host: "exact", route: "text", client: "text", ray: "exact" } },
  ray: { about: "Eventos de seguridad de una petición, por su Ray ID.", read: "Si aparece, dice qué hizo el borde con ella.", limits: "No encontrarlo no prueba nada: puede haber muestreo. Un Ray ID puede repetirse.", needs: ["ray"], columns: { zone: "exact", time: "time", action: "exact", source: "exact", rule: "exact", ip: "text", host: "exact", route: "text", client: "text", ray: "exact" } },
});

export type NetworkOperation = keyof typeof networkOperations;
export type Capability = { zone: string; dataset: string; enabled: boolean; days: number; hours: number; page: number };

export type Exploration = { purpose: string; dataset: string; select: Record<string, string>; where: Record<string, string>; limit: number; zone?: string };

export type Network = {
  name: string;
  run(operation: NetworkOperation, query: NetworkQuery): Promise<NetworkResult>;
  capabilities(): Promise<{ rows: Capability[]; gaps: Gap[] }>;
  verify(): Promise<{ zone: string; ok: boolean; why?: Why; detail: string }[]>;
  explore(exploration: Exploration, window: Window, kind?: "consulta" | "exploración"): Promise<NetworkResult>;
  schema(search: string): Promise<string>;
};
