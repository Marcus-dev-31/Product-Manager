import { z } from 'zod'

// Misma regla que muestra el frontend al registrarse.
// Se valida acá también porque cualquiera puede llamar a la API sin pasar por la app.
export const passwordSchema = z
    .string('Ingresá una contraseña')
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .regex(/[A-Z]/, 'La contraseña debe tener al menos una mayúscula')
    .regex(/[0-9]/, 'La contraseña debe tener al menos un número')

// Se guarda y se busca siempre en minúsculas y sin espacios:
// "Juan@Gmail.com " y "juan@gmail.com" son la misma cuenta.
// El orden importa: primero se limpia y DESPUÉS se valida el formato.
// Con z.email().trim(), un espacio al copiar y pegar daría "email inválido".
export const emailSchema = z
    .string('Ingresá un email válido')
    .trim()
    .toLowerCase()
    .pipe(z.email('Ingresá un email válido'))

export const registerSchema = z.object({
    businessName: z.string().min(2, 'El nombre del negocio debe tener al menos 2 caracteres').optional(),
    email: emailSchema,
    password: passwordSchema,
    inviteCode: z.string().optional()
})

// En el login no se aplica la regla de contraseña: los usuarios que se
// registraron antes de que existiera tienen que poder seguir entrando.
export const loginSchema = z.object({
    email: emailSchema,
    password: z.string('Ingresá tu contraseña').min(1, 'Ingresá tu contraseña')
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>