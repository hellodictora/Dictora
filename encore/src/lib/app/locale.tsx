import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { spanishMain } from "./spanish-main";
export type Locale = "en" | "es";
const spanish: Record<string, string> = {
  Home: "Inicio",
  Artists: "Artistas",
  Bookings: "Reservas",
  Gigs: "Eventos abiertos",
  Messages: "Mensajes",
  Account: "Cuenta",
  "Sign in": "Iniciar sesión",
  "Sign out": "Cerrar sesión",
  "Founding Artists": "Artistas fundadores",
  Journal: "Revista",
  "Main navigation": "Navegación principal",
  "Mobile navigation": "Navegación móvil",
  "Skip to content": "Ir al contenido",
  "Event checklist": "Lista del evento",
  "Events & bundles": "Eventos y conjuntos",
  "Plans & companies": "Planes y empresas",
  "Revenue & partners": "Ingresos y socios",
  "Artist workspace": "Espacio del artista",
  Operations: "Operaciones",
  Health: "Estado",
  "Assigned reviews": "Revisiones asignadas",
  Disputes: "Disputas",
  Wishlists: "Favoritos",
  Notifications: "Notificaciones",
  "Use dark theme": "Usar tema oscuro",
  "Use light theme": "Usar tema claro",
  More: "Más",
  "More from Encore": "Más de Encore",
  "Market: New Orleans": "Mercado: Nueva Orleans",
  "Editorial desk": "Mesa editorial",
  Recruitment: "Reclutamiento",
  "Make it an Encore.": "Hazlo con Encore.",
  "Sign in to request a booking": "Inicia sesión para solicitar una reserva",
  "Artist & selected add-ons": "Artista y extras seleccionados",
  "Encore fee": "Tarifa de Encore",
  Taxes: "Impuestos",
  Travel: "Traslado",
  "Provisional client subtotal": "Subtotal provisional del cliente",
  "Provisional deposit at signing": "Depósito provisional al firmar",
  "Final total": "Total final",
  Pending: "Pendiente",
  "Balance due before the event. Pending tax and travel are not included.":
    "Saldo pendiente antes del evento. No se incluyen impuestos ni traslado pendientes.",
  "Request first. Review the artist’s quote before accepting.":
    "Solicita primero. Revisa la propuesta del artista antes de aceptar.",
  Package: "Paquete",
  Date: "Fecha",
  Time: "Hora",
  Guests: "Invitados",
  "Event type": "Tipo de evento",
  Venue: "Lugar",
  "Add-ons": "Extras",
  Notes: "Notas",
  "Request to book": "Solicitar reserva",
  "Ask about availability": "Preguntar por disponibilidad",
  Location: "Lugar",
  Message: "Mensaje",
  Optional: "Opcional",
  "Confirm how many guests are coming.": "Confirma cuántos invitados vendrán.",
  "Sample roster preview. No artist is contacted.":
    "Vista previa del roster de muestra. No se contacta a ningún artista.",
  "Preview request": "Previsualizar solicitud",
  Preview: "Vista previa",
  "was not contacted.": "no fue contactado.",
  "This preview was not sent.": "Esta vista previa no se envió.",
  "Find this request in Bookings.": "Encuentra esta solicitud en Reservas.",
  Request: "Solicitud",
  Confirmed: "Confirmada",
  "Quote received": "Propuesta recibida",
  Accepted: "Aceptada",
  "Contract in progress": "Contrato en curso",
  "Attorney review": "Revisión legal",
  Signed: "Firmada",
  "Deposit paid": "Depósito pagado",
  Completed: "Completada",
  Cancelled: "Cancelada",
  "Find artists": "Buscar artistas",
  "No requests yet": "Aún no hay solicitudes",
  "Ask an artist about a date and the request will show up here.":
    "Pregunta a un artista por una fecha y la solicitud aparecerá aquí.",
  "Open conversation": "Abrir conversación",
  "View artist": "Ver artista",
  "Needs reply": "Necesita respuesta",
  Reply: "Responder",
  "Quote sent": "Propuesta enviada",
  "Waiting on guest": "Esperando al invitado",
  Unavailable: "No disponible",
  "Time to be confirmed": "Hora por confirmar",
  "Send quote": "Enviar propuesta",
  "Ask a question": "Hacer una pregunta",
  Back: "Volver",
  Note: "Nota",
  "Add a short note.": "Agrega una nota breve.",
  "Choose a request.": "Elige una solicitud.",
  "No message with the request.": "La solicitud no incluye un mensaje.",
  "request needs a reply": "solicitud necesita respuesta",
  "requests need a reply": "solicitudes necesitan respuesta",
  "Choose an artist account": "Elige una cuenta de artista",
  "Answer": "Responder",
  You: "Tú",
  "Location pending": "Lugar pendiente",
  "Date pending": "Fecha pendiente",
  "Request saved for": "Solicitud guardada para",
  "The artist was notified.": "Se avisó al artista.",
  "Sign in to send this request. Your details stay on this device.":
    "Inicia sesión para enviar esta solicitud. Tus datos se quedan en este dispositivo.",
  "Event date": "Fecha del evento",
  "Choose the event date.": "Elige la fecha del evento.",
  "Add the event location.": "Agrega el lugar del evento.",
  "Check the event details and try again.": "Revisa los datos del evento e inténtalo de nuevo.",
  "The message is too long.": "El mensaje es demasiado largo.",
  "The date still needs confirmation. A request is not a reservation.":
    "La fecha aún necesita confirmación. Una solicitud no es una reserva.",
  Includes: "Incluye",
  "Performance samples": "Muestras",
  "Recent work": "Trabajo reciente",
  "Service details": "Detalles del servicio",
  Portfolio: "Portafolio",
  Packages: "Paquetes",
  About: "Acerca de",
  "Sending request…": "Enviando solicitud…",
  "Same price for every client. VIP changes perks only. No payment is taken.":
    "El mismo precio para cada cliente. VIP solo cambia los beneficios. No se cobra ningún pago.",
  "Booking requests are available in the client view.":
    "Las solicitudes de reserva están disponibles en la vista del cliente.",
  "Loading Encore…": "Cargando Encore…",
  "Try again": "Intentar de nuevo",
  "Encore home": "Inicio de Encore",
  "We couldn’t load this page": "No pudimos cargar esta página",
  "Your saved work is safe. Please try again in a moment.":
    "Tu trabajo guardado está seguro. Inténtalo de nuevo en un momento.",
  "This encore couldn’t be found": "No se encontró esta página",
  "The page may have moved or is no longer available.":
    "La página puede haberse movido o ya no está disponible.",
  "Privacy choices": "Opciones de privacidad",
  "Your privacy choices": "Tus opciones de privacidad",
  "Optional analytics": "Analítica opcional",
  "Marketing measurement": "Medición de marketing",
  "Reject optional": "Rechazar opcionales",
  "Save choices": "Guardar opciones",
};
export function translate(locale: Locale, value: string) {
  return locale === "es" ? (spanish[value] ?? spanishMain[value] ?? value) : value;
}
const Context = createContext<Locale>("en");
export function LocaleProvider({ children, locale }: { children: ReactNode; locale?: Locale }) {
  const [visitor, setVisitor] = useState<Locale>("en");
  useEffect(() => {
    try {
      setVisitor(localStorage.getItem("encore-locale") === "es" ? "es" : "en");
    } catch {
      /* Default English. */
    }
  }, []);
  return <Context value={locale ?? visitor}>{children}</Context>;
}
export function useLocale() {
  const locale = useContext(Context);
  return { locale, t: (value: string | undefined) => translate(locale, value ?? "") };
}
export function saveVisitorLocale(value: Locale) {
  try {
    localStorage.setItem("encore-locale", value);
  } catch {
    /* Optional preference. */
  }
}
