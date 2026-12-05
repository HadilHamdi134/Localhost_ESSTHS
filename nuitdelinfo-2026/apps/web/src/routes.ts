import { getTour } from './data/museum';

export const homePath = '/';
export const roomsPath = '/salles';
export const ephemeralPath = '/ephemere';
export const tourEndPath = '/visite/fin';
export const verifierPath = '/verifier';
export const methodePath = '/methode';
export const traverseePath = '/traversee';
export const quizPath = '/traversee/quiz';
export const registrePath = '/registre';
export const carnetPath = '/carnet';
export const roomPath = (id: string) => `/salle/${id}`;
export const exhibitPath = (id: string) => `/expo/${id}`;

/** The guided tour starts at the first exhibit of the first room. */
export const tourStartPath = () => exhibitPath(getTour()[0]?.id ?? '');
