import type {Language} from '../types/rental';

export interface FormTranslations {
  languageLabel: string;
  switchLanguageAria: string;
  livePhrases: string[];
  propertySummaryLabel: string;
  monthlyRentLabel: string;
  representativeLabel: string;
  viewListingLabel: string;
  formHeading: string;
  formSubheading: string;
  requiredNote: string;
  nameLabel: string;
  namePlaceholder: string;
  nameRequiredError: string;
  phoneLabel: string;
  phonePlaceholder: string;
  phoneRequiredError: string;
  phoneInvalidError: string;
  occupantsLabel: string;
  occupantsOptions: string[];
  occupantsCustomPlaceholder: string;
  petsLabel: string;
  petsNo: string;
  petsYes: string;
  petDetailsPlaceholder: string;
  moveInDateLabel: string;
  moveInDateHint: string;
  intentLabel: string;
  intentTourOnlyTitle: string;
  intentTourOnlyDesc: string;
  intentFullDetailsTitle: string;
  intentFullDetailsDesc: string;
  submitButton: string;
  submittingButton: string;
  submitErrorGeneric: string;
  popupBadge: string;
  popupTitle: string;
  popupSubtitle: string;
  popupSummaryName: string;
  popupSummaryPhone: string;
  popupSummaryProperty: string;
  popupSummaryMoveIn: string;
  popupSummaryIntent: string;
  popupExitButton: string;
  popupSubmitAnother: string;
  exitedTitle: string;
  exitedSubtitle: string;
  duplicateTitle: string;
  duplicatePhoneMessage: string;
  duplicateNameMessage: string;
  duplicateBothMessage: string;
  duplicateActionButton: string;
  scrollHint: string;
}

export const FORM_TRANSLATIONS: Record<Language, FormTranslations> = {
  en: {
    languageLabel: 'English',
    switchLanguageAria: 'Switch form language between English and Spanish',
    livePhrases: [
      'Now accepting qualified inquiries for immediate review',
      'Request complete lease details or schedule a private viewing',
      'Direct coordination with your dedicated leasing coordinator',
    ],
    propertySummaryLabel: 'Featured Residence',
    monthlyRentLabel: 'Monthly Rent',
    representativeLabel: 'Coordinator',
    viewListingLabel: 'View Original Listing',
    formHeading: 'Rental Inquiry & Tour Request',
    formSubheading:
      'Share your move-in preferences below. Our team responds promptly with full details or to coordinate your tour.',
    requiredNote: 'Name and phone number are required to submit your request.',
    nameLabel: 'Full Name',
    namePlaceholder: 'e.g. Jordan Taylor',
    nameRequiredError: 'Please enter your full name to continue.',
    phoneLabel: 'Phone Number',
    phonePlaceholder: 'e.g. (302) 555-0194',
    phoneRequiredError: 'Please enter your phone number to continue.',
    phoneInvalidError: 'Please enter a valid phone number (at least 7 digits).',
    occupantsLabel: 'How many people will live in the property?',
    occupantsOptions: ['1 Person', '2 People', '3 People', '4+ People'],
    occupantsCustomPlaceholder: 'Or enter exact number',
    petsLabel: 'Do you have any pets?',
    petsNo: 'No pets',
    petsYes: 'Yes, I have pets',
    petDetailsPlaceholder: 'Type & count (e.g. 1 small dog, 15 lbs)',
    moveInDateLabel: 'Preferred Move-In Date',
    moveInDateHint: 'Select your target move-in date',
    intentLabel: 'How would you like to proceed?',
    intentFullDetailsTitle: 'Request Full Property Details',
    intentFullDetailsDesc:
      'I want complete lease terms, utilities, requirements, and more info before visiting.',
    intentTourOnlyTitle: 'Schedule a Viewing Only',
    intentTourOnlyDesc: 'I mainly want to visit and see the property in person.',
    submitButton: 'Submit Rental Inquiry',
    submittingButton: 'Sending Request...',
    submitErrorGeneric: 'Something went wrong while submitting. Please try again.',
    popupBadge: 'Inquiry Confirmed',
    popupTitle: 'Your request has been received',
    popupSubtitle:
      'Thank you for reaching out. Your leasing coordinator has received your details and will contact you shortly.',
    popupSummaryName: 'Applicant',
    popupSummaryPhone: 'Phone',
    popupSummaryProperty: 'Property',
    popupSummaryMoveIn: 'Target Move-In',
    popupSummaryIntent: 'Preference',
    popupExitButton: 'Exit',
    popupSubmitAnother: 'Another One',
    exitedTitle: 'Session Closed',
    exitedSubtitle: 'Your inquiry has been submitted. You may safely close this tab now.',
    duplicateTitle: 'Already In Processing',
    duplicatePhoneMessage:
      'An inquiry with this phone number is already being processed. Please enter a different phone number to continue.',
    duplicateNameMessage:
      'An inquiry under this name is already being processed. Please enter a different name to continue.',
    duplicateBothMessage:
      'An inquiry with this name and phone number is already being processed. Please use another name and phone number.',
    duplicateActionButton: 'Enter Another',
    scrollHint: 'Complete your inquiry below',
  },
  es: {
    languageLabel: 'Español',
    switchLanguageAria: 'Cambiar el idioma del formulario entre inglés y español',
    livePhrases: [
      'Aceptando solicitudes calificadas para revisión inmediata',
      'Solicite todos los detalles del contrato o programe una visita privada',
      'Coordinación directa con su representante de arrendamiento',
    ],
    propertySummaryLabel: 'Propiedad Destacada',
    monthlyRentLabel: 'Renta Mensual',
    representativeLabel: 'Coordinador',
    viewListingLabel: 'Ver Anuncio Original',
    formHeading: 'Solicitud de Alquiler y Visita',
    formSubheading:
      'Comparta sus preferencias de mudanza a continuación. Nuestro equipo responderá pronto con los detalles completos o para coordinar su visita.',
    requiredNote: 'El nombre y el número de teléfono son obligatorios para enviar la solicitud.',
    nameLabel: 'Nombre Completo',
    namePlaceholder: 'Ej. Sofía Martínez',
    nameRequiredError: 'Por favor ingrese su nombre completo para continuar.',
    phoneLabel: 'Número de Teléfono',
    phonePlaceholder: 'Ej. (302) 555-0194',
    phoneRequiredError: 'Por favor ingrese su número de teléfono para continuar.',
    phoneInvalidError: 'Ingrese un número de teléfono válido (mínimo 7 dígitos).',
    occupantsLabel: '¿Cuántas personas vivirán en la propiedad?',
    occupantsOptions: ['1 Persona', '2 Personas', '3 Personas', '4+ Personas'],
    occupantsCustomPlaceholder: 'O escriba el número exacto',
    petsLabel: '¿Tiene mascotas?',
    petsNo: 'Sin mascotas',
    petsYes: 'Sí, tengo mascotas',
    petDetailsPlaceholder: 'Tipo y cantidad (ej. 1 perro pequeño)',
    moveInDateLabel: 'Fecha Estimada de Mudanza',
    moveInDateHint: 'Seleccione su fecha deseada de ingreso',
    intentLabel: '¿Cómo le gustaría continuar?',
    intentFullDetailsTitle: 'Quiero Más Detalles Completos',
    intentFullDetailsDesc:
      'Deseo conocer mejor los requisitos, servicios, contrato y detalles completos antes de visitar.',
    intentTourOnlyTitle: 'Solo Quiero Ver la Propiedad',
    intentTourOnlyDesc: 'Principalmente deseo agendar una visita para conocer el lugar en persona.',
    submitButton: 'Enviar Solicitud de Alquiler',
    submittingButton: 'Enviando Solicitud...',
    submitErrorGeneric: 'Ocurrió un error al enviar. Por favor intente nuevamente.',
    popupBadge: 'Solicitud Confirmada',
    popupTitle: 'Su solicitud ha sido recibida',
    popupSubtitle:
      'Gracias por contactarnos. Su coordinador ha recibido sus datos y se comunicará con usted muy pronto.',
    popupSummaryName: 'Solicitante',
    popupSummaryPhone: 'Teléfono',
    popupSummaryProperty: 'Propiedad',
    popupSummaryMoveIn: 'Fecha de Mudanza',
    popupSummaryIntent: 'Preferencia',
    popupExitButton: 'Salir',
    popupSubmitAnother: 'Enviar Otra',
    exitedTitle: 'Sesión Finalizada',
    exitedSubtitle: 'Su solicitud fue enviada. Puede cerrar esta pestaña de forma segura.',
    duplicateTitle: 'Ya Está en Proceso',
    duplicatePhoneMessage:
      'Ya existe una solicitud en proceso con este número de teléfono. Por favor ingrese otro número para continuar.',
    duplicateNameMessage:
      'Ya existe una solicitud en proceso con este nombre. Por favor ingrese otro nombre para continuar.',
    duplicateBothMessage:
      'Ya existe una solicitud en proceso con este nombre y teléfono. Por favor utilice otro nombre y teléfono.',
    duplicateActionButton: 'Ingresar Otro',
    scrollHint: 'Complete su solicitud abajo',
  },
};
