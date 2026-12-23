import { create } from "zustand";
import { type EstadoSala, estadoInicialSala } from "./estado.ts";

/** O store da sala aberta: a visão que chega do servidor e o estado da conexão. */
export const useSala = create<EstadoSala>()(() => estadoInicialSala(""));
