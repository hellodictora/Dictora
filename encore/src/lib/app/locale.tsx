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
  "Revise quote": "Revisar propuesta",
  "Send revised quote": "Enviar propuesta revisada",
  "What will I receive and what will it cost?": "¿Qué recibiré y cuánto costará?",
  "Current quote": "Propuesta vigente",
  "Earlier quote": "Propuesta anterior",
  Included: "Incluido",
  "Unknown cost": "Costo desconocido",
  "Directory starting price": "Precio inicial del directorio",
  "This is not the quote.": "Esto no es la propuesta.",
  "Accepting this quote does not take a payment and does not confirm the booking. The next step is the contract.":
    "Aceptar esta propuesta no cobra un pago y no confirma la reserva. El siguiente paso es el contrato.",
  "Quote accepted. Accepting did not take a payment and did not confirm the booking. The next step is the contract.":
    "Propuesta aceptada. Aceptarla no cobró un pago y no confirmó la reserva. El siguiente paso es el contrato.",
  "This quote expired. It cannot be accepted.": "Esta propuesta venció. No se puede aceptar.",
  "This quote was replaced. It cannot be accepted.":
    "Esta propuesta fue reemplazada. No se puede aceptar.",
  "You opened an earlier quote. This is the current quote.":
    "Abriste una propuesta anterior. Esta es la propuesta vigente.",
  "Accept quote": "Aceptar propuesta",
  "Request a change": "Pedir un cambio",
  Service: "Servicio",
  "Start time": "Hora de inicio",
  "End time": "Hora de fin",
  "Event time zone": "Zona horaria del evento",
  "What is included": "Qué está incluido",
  Price: "Precio",
  Currency: "Moneda",
  Expiration: "Vencimiento",
  Setup: "Montaje",
  Overtime: "Hora extra",
  Amount: "Importe",
  "One item per line": "Un elemento por línea",
  "Open this quote": "Abrir esta propuesta",
  Artist: "Artista",
  "Central Time": "Hora del centro",
  "Eastern Time": "Hora del este",
  "Mountain Time": "Hora de la montaña",
  "Pacific Time": "Hora del Pacífico",
  "Nothing is listed as included.": "No hay nada marcado como incluido.",
  "Name the service.": "Nombra el servicio.",
  "Set the start and end time.": "Indica la hora de inicio y de fin.",
  "The end time needs to be after the start.": "La hora de fin tiene que ser posterior al inicio.",
  "Choose the event time zone.": "Elige la zona horaria del evento.",
  "Enter the price.": "Ingresa el precio.",
  "Choose the currency.": "Elige la moneda.",
  "Check the expiration.": "Revisa el vencimiento.",
  "The expiration needs to be in the future.": "El vencimiento tiene que ser en el futuro.",
  "Check the extra terms.": "Revisa los términos extra.",
  "This quote cannot be accepted.": "Esta propuesta no se puede aceptar.",
  "This request leaves the date open.": "Esta solicitud deja la fecha abierta.",
  "An inquiry leaves the date open. Encore does not place a temporary hold.":
    "Una solicitud deja la fecha abierta. Encore no aparta la fecha de forma temporal.",
  "Two inquiries for the same date": "Dos solicitudes para la misma fecha",
  "Two performances on the same date": "Dos actuaciones el mismo día",
  "An overnight performance and the following morning": "Una actuación nocturna y la mañana siguiente",
  "Two confirms for the same time": "Dos confirmaciones para la misma hora",
  "No confirmed booking. This date stays open.": "No hay una reserva confirmada. Esta fecha sigue abierta.",
  Booked: "Reservada",
  "Request another time": "Pedir otro horario",
  "Another time requested.": "Se pidió otro horario.",
  "Confirm this time": "Confirmar este horario",
  "Add the start and end time before confirming this time.":
    "Agrega la hora de inicio y de fin antes de confirmar este horario.",
  "This time is no longer open. Request another time.":
    "Este horario ya no está abierto. Pide otro horario.",
  "This booking is already confirmed.": "Esta reserva ya está confirmada.",
  "Booking confirmed.": "Reserva confirmada.",
  "This booking is not ready to confirm.": "Esta reserva todavía no se puede confirmar.",
  Calendar: "Calendario",
  "This quote is not on this device. In this preview, the quote stays on the device where the request was saved.":
    "Esta propuesta no está en este dispositivo. En esta vista previa, la propuesta se queda en el dispositivo donde se guardó la solicitud.",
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
