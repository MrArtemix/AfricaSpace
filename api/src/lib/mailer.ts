/**
 * Envoi d'emails transactionnels via le SDK Resend.
 *
 * Si `RESEND_API_KEY` n'est pas défini (dev local), on retombe sur un
 * `console.log` du contenu — pratique pour récupérer les liens sans mailer.
 * On ne throw jamais : un échec d'email ne doit pas casser le flux d'auth.
 */
import { Resend } from "resend";
import { env } from "../env";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
const FROM = env.MAIL_FROM ?? "no-reply@africaspace.africa";

type SendArgs = { to: string; subject: string; html: string; text: string };

async function send({ to, subject, html, text }: SendArgs): Promise<void> {
  if (!resend) {
    console.log(`[mail:dev] → ${to} | ${subject}\n${text}`);
    return;
  }
  const { error } = await resend.emails.send({ from: FROM, to, subject, html, text });
  if (error) console.error(`[mail] échec envoi à ${to} :`, error);
}

/** Gabarit HTML sobre, thème « cosmique » (nuit + accent solaire). */
function layout(title: string, bodyHtml: string): string {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#0b0e1a;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#e7e9f0">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:480px;background:#12172a;border-radius:16px;border:1px solid #232a45;padding:32px">
        <tr><td>
          <div style="font-weight:700;font-size:18px;color:#e8c97a;margin-bottom:24px;letter-spacing:.3px">Africa&nbsp;Space</div>
          <h1 style="font-size:20px;margin:0 0 16px;color:#fff">${title}</h1>
          ${bodyHtml}
          <p style="color:#8b93ad;font-size:13px;margin-top:32px">Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
        </td></tr>
      </table>
      <p style="color:#59617d;font-size:12px;margin-top:16px">Africa Space — La plateforme mondiale du secteur spatial, née d'Afrique.</p>
    </td></tr>
  </table></body></html>`;
}

function button(url: string, label: string): string {
  return `<a href="${url}" style="display:inline-block;background:#e8c97a;color:#0b0e1a;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700">${label}</a>`;
}

export async function sendMagicLinkEmail(to: string, url: string): Promise<void> {
  await send({
    to,
    subject: "Votre lien de connexion Africa Space",
    html: layout(
      "Connexion à Africa Space",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Cliquez sur le bouton ci-dessous pour vous connecter. Ce lien expire dans 1 heure.</p>
       <p style="margin:24px 0">${button(url, "Se connecter")}</p>
       <p style="font-size:12px;color:#8b93ad;word-break:break-all">${url}</p>`,
    ),
    text: `Votre lien de connexion Africa Space (valable 1h) : ${url}`,
  });
}

export async function sendResetPasswordEmail(to: string, url: string): Promise<void> {
  await send({
    to,
    subject: "Réinitialisation de votre mot de passe Africa Space",
    html: layout(
      "Réinitialiser votre mot de passe",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Cliquez ci-dessous pour choisir un nouveau mot de passe. Ce lien expire dans 1 heure.</p>
       <p style="margin:24px 0">${button(url, "Réinitialiser le mot de passe")}</p>
       <p style="font-size:12px;color:#8b93ad;word-break:break-all">${url}</p>`,
    ),
    text: `Réinitialiser votre mot de passe Africa Space (valable 1h) : ${url}`,
  });
}

/** Notifie le demandeur que sa revendication d'entité est enregistrée (F-ANN-04). */
export async function sendClaimReceivedEmail(
  to: string,
  entityName: string,
  claimId: string,
): Promise<void> {
  await send({
    to,
    subject: `Votre demande de revendication est enregistrée — ${entityName}`,
    html: layout(
      "Demande bien reçue",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Votre demande de revendication de <strong style="color:#fff">${entityName}</strong> a été enregistrée (référence <strong>#${claimId}</strong>). Nos équipes l'examinent sous 72 heures ouvrables.</p>`,
    ),
    text: `Votre demande de revendication de ${entityName} est enregistrée (réf #${claimId}). Examen sous 72h ouvrables.`,
  });
}

/** Notifie le demandeur que sa revendication est approuvée (F-ANN-04). */
export async function sendClaimApprovedEmail(
  to: string,
  entityName: string,
  dashboardUrl: string,
): Promise<void> {
  await send({
    to,
    subject: `Revendication approuvée — ${entityName}`,
    html: layout(
      "Revendication approuvée",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Vous gérez désormais la fiche de <strong style="color:#fff">${entityName}</strong>. Rendez-vous sur votre tableau de bord pour personnaliser votre niche.</p>
       <p style="margin:24px 0">${button(dashboardUrl, "Accéder à mon tableau de bord")}</p>`,
    ),
    text: `Votre revendication de ${entityName} est approuvée. Tableau de bord : ${dashboardUrl}`,
  });
}

/** Notifie le demandeur que sa revendication est rejetée (F-ANN-04). */
export async function sendClaimRejectedEmail(
  to: string,
  entityName: string,
  reason?: string,
): Promise<void> {
  const reasonHtml = reason
    ? `<p style="font-size:14px;line-height:1.6;color:#c7ccdd;margin-top:12px"><strong style="color:#fff">Motif :</strong> ${reason}</p>`
    : "";
  await send({
    to,
    subject: `Revendication refusée — ${entityName}`,
    html: layout(
      "Revendication refusée",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Votre demande de revendication de <strong style="color:#fff">${entityName}</strong> n'a pas été retenue.</p>
       ${reasonHtml}
       <p style="font-size:14px;line-height:1.6;color:#c7ccdd;margin-top:16px">Vous pouvez soumettre une nouvelle demande avec des justifications complémentaires.</p>`,
    ),
    text: `Votre revendication de ${entityName} a été refusée.${reason ? ` Motif : ${reason}` : ""}`,
  });
}

/** Demande d'inscription d'organisation reçue. */
export async function sendRegisterReceivedEmail(
  to: string,
  orgName: string,
  requestId: string,
): Promise<void> {
  await send({
    to,
    subject: `Demande d'inscription reçue — ${orgName}`,
    html: layout(
      "Demande bien reçue",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Votre demande d'inscription pour <strong style="color:#fff">${orgName}</strong> a été enregistrée (référence <strong>#${requestId}</strong>). Nos équipes l'examinent sous 72 heures ouvrables. Aucun compte n'est actif tant que la demande n'est pas approuvée.</p>`,
    ),
    text: `Demande d'inscription pour ${orgName} enregistrée (réf #${requestId}). Examen sous 72h ouvrables.`,
  });
}

/** Inscription d'organisation approuvée. */
export async function sendRegisterApprovedEmail(
  to: string,
  orgName: string,
  signInUrl: string,
  dashboardUrl: string,
): Promise<void> {
  await send({
    to,
    subject: `Organisation approuvée — ${orgName}`,
    html: layout(
      "Votre organisation est approuvée",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">L'espace de travail de <strong style="color:#fff">${orgName}</strong> est prêt. Connectez-vous avec cet email (lien magique) pour accéder à votre tableau de bord.</p>
       <p style="margin:24px 0">${button(signInUrl, "Se connecter")}</p>
       <p style="font-size:12px;color:#8b93ad">Tableau de bord : <a href="${dashboardUrl}" style="color:#e8c97a">${dashboardUrl}</a></p>`,
    ),
    text: `Organisation ${orgName} approuvée. Connexion : ${signInUrl} — Dashboard : ${dashboardUrl}`,
  });
}

/** Inscription d'organisation rejetée. */
export async function sendRegisterRejectedEmail(
  to: string,
  orgName: string,
  reason?: string,
): Promise<void> {
  const reasonHtml = reason
    ? `<p style="font-size:14px;line-height:1.6;color:#c7ccdd;margin-top:12px"><strong style="color:#fff">Motif :</strong> ${reason}</p>`
    : "";
  await send({
    to,
    subject: `Demande d'inscription refusée — ${orgName}`,
    html: layout(
      "Demande refusée",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Votre demande d'inscription pour <strong style="color:#fff">${orgName}</strong> n'a pas été retenue.</p>
       ${reasonHtml}`,
    ),
    text: `Demande d'inscription pour ${orgName} refusée.${reason ? ` Motif : ${reason}` : ""}`,
  });
}

/** Email de bienvenue après inscription (F-AUTH). */
export async function sendWelcomeEmail(
  to: string,
  name: string,
  dashboardUrl: string,
): Promise<void> {
  await send({
    to,
    subject: "Bienvenue sur Africa Space",
    html: layout(
      "Bienvenue sur Africa Space",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Bonjour <strong style="color:#fff">${name}</strong>,</p>
       <p style="font-size:14px;line-height:1.6;color:#c7ccdd;margin-top:12px">Bienvenue sur Africa Space, la plateforme mondiale du secteur spatial née d'Afrique. Explorez l'annuaire, cartographiez l'écosystème et connectez-vous avec les acteurs du spatial.</p>
       <p style="margin:24px 0">${button(dashboardUrl, "Explorer le tableau de bord")}</p>`,
    ),
    text: `Bienvenue sur Africa Space, ${name} ! Tableau de bord : ${dashboardUrl}`,
  });
}

/** Notification de demande de contact reçue (F-CONTACT). */
export async function sendContactRequestEmail(
  to: string,
  entityName: string,
  senderName: string,
  subject: string,
  dashboardUrl: string,
): Promise<void> {
  await send({
    to,
    subject: `Nouvelle demande de contact — ${entityName}`,
    html: layout(
      "Demande de contact reçue",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd"><strong style="color:#fff">${senderName}</strong> vous a envoyé une demande de contact concernant <strong style="color:#fff">${entityName}</strong>.</p>
       <p style="font-size:14px;line-height:1.6;color:#c7ccdd;margin-top:12px"><strong style="color:#fff">Sujet :</strong> ${subject}</p>
       <p style="margin:24px 0">${button(dashboardUrl, "Gérer la demande")}</p>`,
    ),
    text: `${senderName} vous a contacté au sujet de ${entityName} — Sujet : ${subject}. Gérez la demande : ${dashboardUrl}`,
  });
}

export type PulseDigestPayload = {
  vitals: {
    entities: number;
    countries: number;
    satellites: number;
    agencies: number;
  };
  opportunities: { title: string; type: string; startDate: string }[];
  recentSignals: string[];
  url: string;
};

/** Digest continental Pulse (observatoire). */
export async function sendPulseDigestEmail(
  to: string,
  digest: PulseDigestPayload,
): Promise<void> {
  const { vitals: v, opportunities, recentSignals, url } = digest;
  const oppHtml = opportunities.length
    ? `<ul style="padding-left:18px;color:#c7ccdd;font-size:14px;line-height:1.6">${opportunities
        .map(
          (o) =>
            `<li><strong style="color:#fff">${o.title}</strong> <span style="color:#8b93ad">(${o.type})</span></li>`,
        )
        .join("")}</ul>`
    : `<p style="font-size:14px;color:#8b93ad">Aucun événement majeur à l'horizon.</p>`;
  const sigHtml = recentSignals.length
    ? `<ul style="padding-left:18px;color:#c7ccdd;font-size:14px;line-height:1.6">${recentSignals
        .map((t) => `<li>${t}</li>`)
        .join("")}</ul>`
    : "";

  const textLines = [
    "Pulse continentale — Africa Space",
    `Entités: ${v.entities} · Pays: ${v.countries} · Satellites: ${v.satellites} · Agences: ${v.agencies}`,
    "",
    "À venir:",
    ...opportunities.map((o) => `· ${o.title} (${o.type})`),
    "",
    "Signaux récents:",
    ...recentSignals.map((t) => `· ${t}`),
    "",
    url,
  ];

  await send({
    to,
    subject: "📡 Pulse continentale — Africa Space",
    html: layout(
      "Pulse continentale",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Voici le brief de l'écosystème spatial africain.</p>
       <table role="presentation" width="100%" style="margin:16px 0;border-collapse:collapse">
         <tr>
           <td style="padding:8px;text-align:center;border:1px solid #232a45;border-radius:8px">
             <div style="font-size:20px;font-weight:700;color:#e8c97a">${v.entities}</div>
             <div style="font-size:11px;color:#8b93ad;text-transform:uppercase">Entités</div>
           </td>
           <td style="width:8px"></td>
           <td style="padding:8px;text-align:center;border:1px solid #232a45">
             <div style="font-size:20px;font-weight:700;color:#e8c97a">${v.countries}</div>
             <div style="font-size:11px;color:#8b93ad;text-transform:uppercase">Pays</div>
           </td>
         </tr>
         <tr><td colspan="3" style="height:8px"></td></tr>
         <tr>
           <td style="padding:8px;text-align:center;border:1px solid #232a45">
             <div style="font-size:20px;font-weight:700;color:#e8c97a">${v.satellites}</div>
             <div style="font-size:11px;color:#8b93ad;text-transform:uppercase">Satellites</div>
           </td>
           <td style="width:8px"></td>
           <td style="padding:8px;text-align:center;border:1px solid #232a45">
             <div style="font-size:20px;font-weight:700;color:#e8c97a">${v.agencies}</div>
             <div style="font-size:11px;color:#8b93ad;text-transform:uppercase">Agences</div>
           </td>
         </tr>
       </table>
       <h2 style="font-size:15px;color:#fff;margin:24px 0 8px">À venir</h2>
       ${oppHtml}
       ${sigHtml ? `<h2 style="font-size:15px;color:#fff;margin:24px 0 8px">Signaux récents</h2>${sigHtml}` : ""}
       <p style="margin:24px 0">${button(url, "Ouvrir Pulse")}</p>`,
    ),
    text: textLines.join("\n"),
  });
}

/** Notification d'invitation à un événement (F-EVT). */
export async function sendEventInviteEmail(
  to: string,
  eventTitle: string,
  eventDate: string,
  eventUrl: string,
  registrationUrl?: string,
): Promise<void> {
  const registerBtn = registrationUrl
    ? `<p style="margin:24px 0">${button(registrationUrl, "S'inscrire")}</p>`
    : "";
  await send({
    to,
    subject: `Invitation — ${eventTitle}`,
    html: layout(
      "Invitation à un événement",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Vous êtes invité à l'événement <strong style="color:#fff">${eventTitle}</strong> prévu le <strong style="color:#fff">${eventDate}</strong>.</p>
       <p style="margin:24px 0">${button(eventUrl, "Voir l'événement")}</p>
       ${registerBtn}`,
    ),
    text: `Invitation : ${eventTitle} le ${eventDate}. Détails : ${eventUrl}`,
  });
}

/** Notifie l'organisateur qu'un événement a été approuvé (F-EVT-04). */
export async function sendEventApprovedEmail(
  to: string,
  eventTitle: string,
  eventUrl: string,
): Promise<void> {
  await send({
    to,
    subject: `Événement publié — ${eventTitle}`,
    html: layout(
      "Événement publié",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Votre événement <strong style="color:#fff">${eventTitle}</strong> a été publié et est maintenant visible par la communauté Africa Space.</p>
       <p style="margin:24px 0">${button(eventUrl, "Voir l'événement")}</p>`,
    ),
    text: `Votre événement "${eventTitle}" a été publié. ${eventUrl}`,
  });
}

/** Notifie l'organisateur qu'un événement a été rejeté (F-EVT-04). */
export async function sendEventRejectedEmail(
  to: string,
  eventTitle: string,
  reason: string,
): Promise<void> {
  await send({
    to,
    subject: `Événement non retenu — ${eventTitle}`,
    html: layout(
      "Événement non retenu",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Votre événement <strong style="color:#fff">${eventTitle}</strong> n'a pas été retenu par notre équipe de modération.</p>
       <p style="font-size:14px;line-height:1.6;color:#c7ccdd;margin-top:12px"><strong style="color:#fff">Motif :</strong> ${reason}</p>`,
    ),
    text: `Votre événement "${eventTitle}" n'a pas été retenu. Motif : ${reason}`,
  });
}

/** Notifie le owner qu'une entité a été vérifiée (F-ADMIN-05). */
export async function sendEntityVerifiedEmail(
  to: string,
  entityName: string,
  dashboardUrl: string,
): Promise<void> {
  await send({
    to,
    subject: `Entité vérifiée — ${entityName}`,
    html: layout(
      "Entité vérifiée",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Votre entité <strong style="color:#fff">${entityName}</strong> a été vérifiée par l'équipe Africa Space. Votre fiche est désormais visible publiquement.</p>
       <p style="margin:24px 0">${button(dashboardUrl, "Gérer ma fiche")}</p>`,
    ),
    text: `Votre entité "${entityName}" a été vérifiée. ${dashboardUrl}`,
  });
}

/** Notifie le owner qu'une entité a été certifiée AfSA (F-ADMIN-05). */
export async function sendEntityCertifiedEmail(
  to: string,
  entityName: string,
  dashboardUrl: string,
): Promise<void> {
  await send({
    to,
    subject: `Certification AfSA — ${entityName}`,
    html: layout(
      "Entité certifiée AfSA",
       `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Félicitations ! Votre entité <strong style="color:#fff">${entityName}</strong> a reçu la certification de l'Agence Spatiale Africaine (AfSA). Un badge doré s'affiche sur votre fiche.</p>
       <p style="margin:24px 0">${button(dashboardUrl, "Voir ma fiche")}</p>`,
    ),
    text: `Votre entité "${entityName}" est certifiée AfSA ! ${dashboardUrl}`,
  });
}

/** Résumé hebdomadaire newsletter (F-NEWSLETTER). */
export async function sendWeeklyDigestEmail(
  to: string,
  entityCount: number,
  eventCount: number,
  newEntities: { name: string; slug: string }[],
  upcomingEvents: { title: string; startDate: string }[],
  appUrl: string,
): Promise<void> {
  const entitiesList = newEntities
    .slice(0, 5)
    .map(
      (e) =>
        `<li style="margin:4px 0"><a href="${appUrl}/entity/${e.slug}" style="color:#e8c97a;text-decoration:none">${e.name}</a></li>`,
    )
    .join("");
  const eventsList = upcomingEvents
    .slice(0, 5)
    .map((e) => `<li style="margin:4px 0">${e.title} — ${new Date(e.startDate).toLocaleDateString("fr")}</li>`)
    .join("");

  await send({
    to,
    subject: "Résumé hebdomadaire — Africa Space",
    html: layout(
      "Votre résumé de la semaine",
      `<p style="font-size:14px;line-height:1.6;color:#c7ccdd">Voici les dernières actualités de l'écosystème spatial africain et mondial.</p>
       <p style="font-size:14px;color:#c7ccdd;margin-top:16px"><strong style="color:#fff">${entityCount}</strong> entités référencées · <strong style="color:#fff">${eventCount}</strong> événements</p>
       ${entitiesList ? `<h2 style="font-size:16px;color:#e8c97a;margin-top:24px">Nouvelles entités</h2><ul style="list-style:none;padding:0;color:#c7ccdd;font-size:14px">${entitiesList}</ul>` : ""}
       ${eventsList ? `<h2 style="font-size:16px;color:#e8c97a;margin-top:24px">Prochains événements</h2><ul style="list-style:none;padding:0;color:#c7ccdd;font-size:14px">${eventsList}</ul>` : ""}
       <p style="margin:24px 0">${button(appUrl, "Explorer Africa Space")}</p>`,
    ),
    text: `Résumé hebdomadaire Africa Space : ${entityCount} entités, ${eventCount} événements.`,
  });
}
