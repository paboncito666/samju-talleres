# Plantillas de correo de Supabase Auth

Copias versionadas de las plantillas configuradas en **Authentication → Emails → Templates** del proyecto de Supabase. Usan el mismo diseño que el aviso «Listo para entrega» (`lib/notificaciones/listo-para-entrega.ts`).

| Archivo | Plantilla en el panel | Asunto |
| --- | --- | --- |
| `invite.html` | Invite user | Invitación a SAMJU Talleres |
| `recovery.html` | Reset password | Restablece tu contraseña de SAMJU Talleres |
| `confirmation.html` | Confirm sign up | Confirma tu correo electrónico |
| `magic_link.html` | Magic link or OTP | Tu enlace de acceso a SAMJU Talleres |
| `email_change.html` | Change email address | Confirma tu nuevo correo electrónico |
| `reauthentication.html` | Reauthentication | `{{ .Token }}` es tu código de verificación |

Para aplicarlas, abre cada plantilla en el panel, pega el contenido del archivo en **Body → Source**, revisa el asunto y pulsa **Save changes**. Los enlaces usan `{{ .ConfirmationURL }}`, igual que las plantillas originales, así que el flujo de `/auth/callback` no cambia.
