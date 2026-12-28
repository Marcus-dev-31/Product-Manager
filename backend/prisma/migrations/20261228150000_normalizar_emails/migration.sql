-- Normaliza los emails existentes: minúsculas y sin espacios.
-- Desde este cambio, el backend guarda y busca los emails así, y una cuenta
-- registrada como "Juan@Gmail.com" no se encontraría al iniciar sesión.
-- Si hubiera dos cuentas que solo difieren en mayúsculas, la columna es
-- única y Postgres rechaza la instrucción entera sin cambiar nada.
UPDATE "User" SET "email" = LOWER(TRIM("email")) WHERE "email" <> LOWER(TRIM("email"));