// Regla de contraseña segura. El backend valida lo mismo (passwordSchema),
// así que si cambia acá, tiene que cambiar allá también.
export const PASSWORD_RULES =
    "La contraseña debe tener al menos 8 caracteres, una mayúscula y un número";

export const isValidPassword = (password: string): boolean =>
    password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password);