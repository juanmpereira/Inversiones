# Inversiones

Panel web para seguir inversiones desde un archivo de Drive. Lee las operaciones de `Compras` y `Ventas`, obtiene cotizaciones de mercado y MEP al actualizar, y conserva los FCI manuales desde `FCI`.

## Cuentas y privacidad

Cada persona crea su usuario y contraseña desde la pantalla inicial. Las contraseñas se guardan derivadas con scrypt; cada cuenta guarda su propio ID de Drive y la API de cartera exige una sesión. Al iniciar sesión, si ya conectó una hoja, el dashboard carga directamente; una cuenta nueva ve el formulario de conexión. Como no se pide email, no hay recuperación automática: cada usuario debe guardar su contraseña.

La base SQLite guarda usuarios, hashes, sesiones y links de hojas en `DATA_DIR` (por defecto, fuera de la carpeta pública del proyecto). **En Railway es obligatorio montar un Volume en `/data` y configurar `DATA_DIR=/data`**; si no, las cuentas se perderán al reemplazar el contenedor. Usá una sola réplica para este servicio SQLite. La cookie de sesión dura 14 días y se invalida al cerrar sesión.

Para agregar amistades, compartiles el URL de Railway: crean una cuenta propia, pegan el link de su archivo y comparten ese archivo con el correo de la cuenta de servicio que muestra el onboarding. El correo necesita permiso de Editor para registrar operaciones; la hoja no se publica. La cuenta de servicio puede acceder solamente a los archivos que sus dueños le compartan.

## Conexión segura con el archivo de Drive

La aplicación lee el archivo actual de Drive: descarga el XLSX, o exporta temporalmente una hoja nativa de Google a XLSX, y procesa la pestaña indicada. Al registrar operaciones, agrega una fila en `Compras` o `Ventas` (crea `Ventas` si todavía no existe). No hace falta publicar la hoja. Las credenciales se usan solo en el servidor; para poder guardar operaciones, la cuenta de servicio necesita permiso de Editor sobre el archivo.

1. En [Google Cloud Console](https://console.cloud.google.com/), seleccioná el proyecto de la cuenta de servicio y habilitá **Google Drive API** y **Google Sheets API** en **APIs y servicios → Biblioteca**.
2. La cuenta de servicio debe tener una clave JSON válida. Conservá el archivo de clave en privado y no lo subas a GitHub.
3. Compartí el archivo actual de Drive con el valor `client_email` del JSON, con permiso de **Editor** para habilitar el registro de operaciones. El archivo no necesita ser público.
4. En Railway, configurá `GOOGLE_SERVICE_ACCOUNT_JSON` con el JSON completo de la clave.
5. El ID del archivo y los nombres `Compras`, `Ventas`, `FCI`, `Liquidez` y `Empresa` son valores predeterminados. `Compras` es obligatoria; `FCI`, `Ventas`, `Liquidez` y `Empresa` son opcionales y sus secciones no aparecen cuando la pestaña no existe. Si cambiás nombres, usá `GOOGLE_DRIVE_FILE_ID`, `GOOGLE_PURCHASES_SHEET_NAME`, `GOOGLE_SALES_SHEET_NAME`, `GOOGLE_FCI_SHEET_NAME`, `GOOGLE_LIQUIDITY_SHEET_NAME` y `GOOGLE_COMPANY_SHEET_NAME`. Por compatibilidad, `GOOGLE_SHEETS_ID` también se acepta como ID del archivo.
6. En local, configurá esas variables en `.env`; luego iniciá o reiniciá el servidor. En Railway, guardá las variables y redeplegá.

### Probar localmente

Requiere Node.js 18 o superior. Copiá `.env.example` como `.env`, reemplazá `GOOGLE_SERVICE_ACCOUNT_JSON` por el contenido real del JSON descargado y confirmá que la cuenta de servicio tenga permiso de Editor sobre el archivo de Drive. `.env` está excluido de Git; no compartas ni subas ese archivo.

Luego ejecutá `npm start`, abrí `http://localhost:3000`, creá tu cuenta y conectá el link del archivo. La ruta `/health` sirve para comprobar que el servidor está activo.

## Cómo interpreta las operaciones

- `Compras` requiere `Fecha`, `Simbolo`, `Tipo`, `Cantidad`, `Moneda`, `Precio unitario` y `Mep`. La columna `Precio objetivo` es opcional y se expresa en USD, como el precio de la acción subyacente, también para CEDEARs. Si un símbolo tiene varios objetivos, se usa el último valor no vacío de una compra, según su fecha (y el orden de las filas si coinciden). No hace falta incluir la columna para seguir usando hojas existentes. `Ventas` usa `Fecha`, `Simbolo`, `Cantidad`, `Moneda`, `Precio Unitario` y `Mep`.
- Un precio objetivo opcional con un valor inválido se ignora y se informa como advertencia; no bloquea la carga del resto de la cartera.
- Las ventas se aplican cronológicamente a las compras del mismo símbolo con costo promedio ponderado. Así se calcula la cantidad abierta, el costo que queda y la ganancia realizada; vender más unidades que las compradas genera un error explícito.
- Para operaciones en ARS se usa el MEP anotado en esa fila; si está vacío, se busca el MEP histórico de esa fecha o el día hábil anterior. Para operaciones en USD se usa directamente el precio USD.
- Las cotizaciones de `CEDEAR` se consultan como `SIMBOLO.BA` en Yahoo Finance; otros tipos usan el símbolo tal cual. Se muestra la cotización diaria más reciente disponible, que puede tener demora y no constituye un feed en tiempo real.
- El valor y las ganancias se presentan en USD y ARS. Las tenencias CEDEAR en ARS se convierten a USD con el MEP actual; el resultado en ARS se calcula contra la base de compra histórica en pesos.
- `FCI` es opcional y, si existe, conserva `Activo`, `Cantidad`, `Precio Compra`, `Invertido`, `Valor Actual`, `Ganancia $`, `Ganancia %` y `Precio Actual`; sus datos son manuales y, por el formato del libro, se interpretan como USD. Los FCI se incluyen en valores y ganancias, pero se excluyen de la distribución por activo.
- `Liquidez` usa `Concepto`, `Categoria`, `Moneda` e `Importe`. Todo efectivo se suma al patrimonio en ambas monedas. Solo filas `Liquidez` denominadas en `ARS` entran en el gráfico; filas `Reserva` (por ejemplo, banco o caja en USD) quedan fuera.
- `Empresa` usa `Simbolo`, `Tipo`, `Cantidad` y `Moneda`. La cotización se busca con la misma fuente que las acciones; su valor cuenta en el patrimonio pero no en la cartera invertida ni en la distribución. Sin costo de adquisición no se calcula ganancia para esas acciones. Si la cantidad está vacía o no es numérica, se muestra como dato pendiente y no se suma al patrimonio hasta completarla.
- El patrimonio total incluye posiciones abiertas, FCI, efectivo y acciones de Empresa. El capital invertido y las ganancias de inversión excluyen efectivo y acciones de Empresa.
- El dashboard separa `Inicio` (patrimonio, invertido, ganancia total y mejor rendimiento), `Mi cartera` (posiciones, liquidez, acciones de Empresa y operaciones cerradas), `Composición objetivo` y `Rendimiento mensual`. En Mi cartera, las posiciones se ordenan por rendimiento porcentual descendente y muestran peso, ganancia abierta en USD, rendimiento y antigüedad promedio ponderada de las unidades que siguen abiertas. Los activos vendidos por completo aparecen en operaciones cerradas.
- En `Mi cartera` se pueden registrar compras y ventas. Las compras se agregan en `Compras`; las ventas, en `Ventas` (la pestaña se crea si falta). La app confirma el rango de la fila guardada. El tipo determina la moneda de operación: CEDEAR en ARS y acción de EE. UU. en USD. El MEP se busca automáticamente para la fecha; el precio objetivo es opcional, en USD, y solo aplica a compras. Antes de guardar una venta se valida que no supere la cantidad disponible a esa fecha. Las ventas afectan la ganancia realizada al estar registradas en `Ventas`; no actualizan el efectivo de `Liquidez`, que se mantiene manualmente, igual que las compras no descuentan efectivo. Las operaciones guardadas modifican el archivo conectado y no se pueden deshacer desde la app.
- En `Inicio`, si una posición abierta con `Precio objetivo` alcanza o supera ese valor, aparece una alerta con el precio en USD de la acción subyacente y el objetivo. Para CEDEARs, se compara con el ticker subyacente sin `.BA`, no con la cotización del CEDEAR en ARS. La cotización diaria de Yahoo Finance puede tener demora; la alerta se actualiza al cargar o refrescar la cartera.
- `Composición objetivo` guarda por cuenta los porcentajes de cada posición cotizable y de toda la liquidez; deben sumar 100%. Permite agregar símbolos que todavía no están en cartera y elegir si se cotizan como `CEDEAR` (ticker `.BA`, precio en ARS) o acción de EE. UU. (ticker normal, precio en USD); por defecto propone CEDEAR. Estima compras y ventas en unidades enteras, muestra el precio y el subtotal en la moneda de negociación y el desvío restante después del redondeo; no modifica la hoja de Google. Excluye FCI y acciones registradas en `Empresa`, y no estima comisiones, impuestos ni restricciones del broker. Los porcentajes y tipos de instrumentos se guardan en SQLite por cuenta.
- La calculadora actualiza valores, pesos y sugerencias de rebalanceo al abrir la sección o actualizar la cartera, conservando los porcentajes objetivo guardados. El peso actual usa exactamente las mismas posiciones, liquidez incluida y denominador que la distribución de Inicio.
- `Rendimiento mensual` compara las acciones y CEDEARs con operaciones registradas contra el S&P 500, hasta 10 años de histórico. Ajusta por compras y ventas para que los movimientos de capital no cuenten como rendimiento, convierte CEDEARs a USD con MEP histórico y muestra el rendimiento acumulado del período en un gráfico de líneas. Permite comparar los últimos 12 meses o elegir un año calendario. Usa cotizaciones históricas ajustadas de Yahoo Finance y solicita una semana previa a la primera operación para cubrir la sesión anterior; si Yahoo no ofrece para un CEDEAR un histórico que llegue hasta su primera compra, usa el histórico de la acción subyacente en USD e informa ese reemplazo. Si aun así falta una cotización inicial, omite ese tramo hasta que haya precios disponibles e informa la limitación. La columna opcional `Precio objetivo` no participa en este cálculo ni en la composición objetivo. Se excluyen FCI, liquidez y acciones de Empresa porque la hoja no contiene su historial. Es una comparación informativa; no incluye comisiones ni impuestos.
- Las cotizaciones de Yahoo Finance y el histórico MEP son fuentes externas y pueden cambiar, retrasarse o no ofrecer un ticker. La app muestra el error si no consigue una cotización necesaria.
- El dashboard es informativo y no constituye una recomendación de inversión.

## Publicación

El proyecto puede seguir desplegándose desde GitHub conectado a Railway. Después de configurar las variables de entorno indicadas, cada `git push` a la rama conectada vuelve a desplegar la aplicación.
