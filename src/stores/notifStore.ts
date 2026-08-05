import { atom } from 'nanostores';

/** Conteo de notificaciones no leídas. Se actualiza desde PanelNav y NotificacionesView. */
export const unreadNotifCount = atom<number>(0);
