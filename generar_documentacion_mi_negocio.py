from pathlib import Path
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(r"C:\Users\Sam\SamGaPa\MiNegocio")
OUT = ROOT / "documentacion"
OUT.mkdir(exist_ok=True)

def set_cell_shading(cell, fill="5B4636"):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)

def set_cell_text(cell, text, bold=False, color=None):
    cell.text = ""
    p = cell.paragraphs[0]
    run = p.add_run(text)
    run.bold = bold
    if color:
        run.font.color.rgb = RGBColor(*color)
    p.paragraph_format.space_after = Pt(0)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER

def add_table(doc, headers, rows, widths=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, header in enumerate(headers):
        set_cell_shading(table.rows[0].cells[i])
        set_cell_text(table.rows[0].cells[i], header, True, (255, 255, 255))
        if widths:
            table.rows[0].cells[i].width = Inches(widths[i])
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            set_cell_text(cells[i], value)
            if widths:
                cells[i].width = Inches(widths[i])
    doc.add_paragraph()
    return table

def add_bullets(doc, values):
    for value in values:
        doc.add_paragraph(value, style="List Bullet")

def add_numbered(doc, values):
    for value in values:
        doc.add_paragraph(value, style="List Number")

def style_document(doc):
    section = doc.sections[0]
    section.top_margin = Inches(0.8)
    section.bottom_margin = Inches(0.75)
    section.left_margin = Inches(0.8)
    section.right_margin = Inches(0.8)
    for name in ["Normal", "Title", "Heading 1", "Heading 2", "Heading 3"]:
        style = doc.styles[name]
        style.font.name = "Times New Roman"
        style._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    doc.styles["Normal"].font.size = Pt(11)
    doc.styles["Normal"].paragraph_format.space_after = Pt(6)
    doc.styles["Normal"].paragraph_format.line_spacing = 1.08
    doc.styles["Title"].font.size = Pt(18)
    doc.styles["Title"].font.color.rgb = RGBColor(60, 43, 30)
    doc.styles["Heading 1"].font.size = Pt(15)
    doc.styles["Heading 1"].font.color.rgb = RGBColor(91, 70, 54)
    doc.styles["Heading 2"].font.size = Pt(12)
    doc.styles["Heading 2"].font.color.rgb = RGBColor(91, 70, 54)
    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer.add_run("Mi Negocio — Documentación actualizada")

def add_title(doc, title, subtitle=None):
    p = doc.add_paragraph(style="Title")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run(title)
    if subtitle:
        p2 = doc.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p2.add_run(subtitle)
        r.italic = True
    doc.add_paragraph()

def create_report():
    doc = Document()
    style_document(doc)
    add_title(doc, "Mi Negocio", "Documentación actualizada del desarrollo móvil")
    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta.add_run("Proyecto escolar de aplicación móvil\n").bold = True
    meta.add_run("Tecnologías: Ionic, Angular standalone, TypeScript, Capacitor, Node.js, Express y TiDB Cloud")

    doc.add_heading("1. Descripción del proyecto", level=1)
    add_table(doc, ["Elemento", "Descripción"], [
        ("Nombre", "Mi Negocio"),
        ("Objetivo", "Apoyar a pequeños emprendimientos con el registro de gastos, inventario y movimientos de productos desde un teléfono Android."),
        ("Alcance", "Registro y acceso de usuarios, consentimiento de privacidad, gastos, productos, movimientos, alertas de stock, fotos locales, tipo de cambio, correo de verificación, recuperación de contraseña y sincronización por cuenta."),
        ("Fuera de alcance", "Ventas, ganancias, facturación, ubicación en segundo plano, notificaciones push y publicación en Google Play."),
    ], [1.4, 5.8])

    doc.add_heading("2. Descripción funcional", level=1)
    doc.add_paragraph("La aplicación separa una portada pública de las secciones privadas. Después de iniciar sesión, la persona puede administrar los datos de su propio negocio. La API mantiene la fuente de datos remota y Capacitor Preferences conserva una caché privada por usuario para mejorar la continuidad de uso.")
    add_bullets(doc, [
        "Inicio: indicadores de gastos del periodo, productos activos y productos con stock bajo.",
        "Gastos: alta, edición, eliminación confirmada, filtros mensuales y total del periodo.",
        "Inventario: productos, stock inicial, mínimo, estado activo/inactivo, iconos DiceBear y fotos locales.",
        "Movimientos: entradas y salidas con validación para impedir existencias negativas.",
        "Cuenta: cierre de sesión, aviso de privacidad y sección Acerca de.",
        "Herramientas: conversión USD a MXN, consulta puntual de ciudad y notificación local de prueba.",
    ])

    doc.add_heading("3. Requisitos y casos de uso", level=1)
    add_table(doc, ["Caso", "Actor", "Flujo resumido", "Resultado"], [
        ("CU01 Registro y acceso", "Usuario", "Registra correo y contraseña, acepta el aviso, recibe código y confirma su correo.", "Sesión JWT y perfil de cuenta."),
        ("CU02 Gestionar inventario", "Usuario autenticado", "Crea o edita productos; define mínimo; puede marcarlos inactivos.", "Existencias derivadas y alerta visual de stock bajo."),
        ("CU03 Registrar gasto", "Usuario autenticado", "Captura fecha, concepto, categoría e importe; consulta filtro mensual.", "Gasto privado guardado y total actualizado."),
        ("CU04 Registrar movimiento", "Usuario autenticado", "Selecciona producto activo, entrada o salida, cantidad y motivo.", "Historial actualizado sin permitir stock negativo."),
        ("CU05 Usar funciones móviles", "Usuario autenticado", "Consulta ciudad, acepta permisos y toma o selecciona foto de producto.", "Ciudad mostrada, notificación local y foto local opcional."),
    ], [1.2, 1.2, 3.0, 1.8])
    doc.add_heading("Narrativa de caso principal: CU02 Gestionar inventario", level=2)
    doc.add_paragraph("El usuario abre Inventario y captura nombre, categoría, stock inicial y stock mínimo. La aplicación valida valores enteros no negativos y el límite del prototipo. Al guardar, sincroniza la operación con la API y actualiza la caché local. Las existencias se calculan a partir del stock inicial y los movimientos; no existe un contador independiente. Si la existencia es menor o igual al mínimo, se muestra una alerta.")
    doc.add_heading("Prototipos implementados", level=2)
    doc.add_paragraph("Las pantallas funcionales son: Portada, Registro, Login, Verificación de correo, Recuperación de contraseña, Inicio, Gastos, Inventario, Movimientos, Tipo de cambio, Cuenta, Aviso de privacidad y Acerca de. La navegación utiliza una barra inferior para las secciones privadas y rutas protegidas por sesión.")

    doc.add_heading("4. Proceso de desarrollo móvil", level=1)
    doc.add_paragraph("Se trabajó con una estrategia iterativa inspirada en Scrum: cada incremento se implementó, probó, compiló y validó antes de avanzar al siguiente módulo.")
    add_table(doc, ["Incremento", "Resultado"], [
        ("Base y dominio", "Modelos, validaciones, cálculo de stock, repositorio y caché local."),
        ("Interfaz", "Rutas standalone, pestañas, formularios reactivos y paleta café-crema."),
        ("Módulos del negocio", "Inventario, gastos, movimientos e indicadores mensuales."),
        ("Servicios externos", "Frankfurter, DiceBear, Resend, Render y TiDB Cloud."),
        ("Funciones móviles", "Cámara, selector seguro de fotos, ubicación aproximada, notificaciones y APK Android."),
        ("Calidad", "Pruebas unitarias e integración simulada; compilación web y APK de depuración."),
    ], [2.1, 5.1])

    doc.add_heading("5. Arquitectura seleccionada", level=1)
    doc.add_paragraph("Se eligió una arquitectura por capas para separar interfaz, reglas de negocio, persistencia local y comunicación remota. Esta decisión reduce la dependencia entre pantallas y evita que cada página gestione su propio estado o acceso a datos.")
    doc.add_heading("Diagrama de arquitectura", level=2)
    diagram = doc.add_table(rows=5, cols=1)
    diagram.style = "Table Grid"
    layers = [
        "Presentación: Ionic Angular standalone — páginas, formularios reactivos y rutas protegidas",
        "Aplicación: servicios Angular, signals/computed, AuthService, NegocioService y servicios de funciones móviles",
        "Dominio: modelos Producto, Gasto y Movimiento; validaciones y cálculo de existencias",
        "Datos locales: Repositories + Capacitor Preferences — caché privada, sesión y fotos locales",
        "Datos remotos: API Express en Render → TiDB Cloud; servicios externos Frankfurter, DiceBear y Resend",
    ]
    for cell, text in zip([r.cells[0] for r in diagram.rows], layers):
        set_cell_text(cell, text, True)
        set_cell_shading(cell, "F0E8DE")
    doc.add_paragraph()
    doc.add_heading("Patrones de diseño utilizados", level=2)
    add_bullets(doc, [
        "Repository y Adapter: encapsulan Capacitor Preferences y las llamadas de estado, evitando acceso directo desde las páginas.",
        "Inyección de dependencias: Angular entrega servicios y adaptadores verificables.",
        "Estado reactivo: signals y computed actualizan indicadores e inventario sin duplicar datos.",
        "Interceptor HTTP: agrega el JWT únicamente a la API propia; no lo envía a Frankfurter, DiceBear ni otros proveedores.",
        "Separación de responsabilidades: fotografías locales no se sincronizan con la API; el stock se deriva de movimientos.",
    ])

    doc.add_heading("6. Frameworks y tecnologías", level=1)
    add_table(doc, ["Tecnología", "Justificación de uso"], [
        ("Ionic + Angular standalone", "Interfaz móvil consistente, navegación Ionic y componentes independientes sin módulos tradicionales."),
        ("TypeScript", "Tipado de entidades de negocio y validaciones más claras."),
        ("Capacitor", "Empaquetado Android y acceso a cámara, ubicación, notificaciones y almacenamiento local."),
        ("Node.js + Express", "API REST ligera para autenticación y datos de cada usuario."),
        ("TiDB Cloud", "Base de datos MySQL compatible para persistencia remota sin conexión directa desde el celular."),
        ("Render", "Servicio HTTPS para publicar la API y permitir que el APK llegue al backend."),
    ], [2.0, 5.2])

    doc.add_heading("7. Estrategia de versionamiento", level=1)
    doc.add_paragraph("El código se administra en Git y se publica en GitHub. La rama principal contiene incrementos funcionales con commits descriptivos. Antes de incorporar una funcionalidad se ejecutan pruebas y compilación. Ejemplos recientes: integración de ubicación y notificaciones, cámara nativa, sesión persistente y pantalla Acerca de.")
    doc.add_paragraph("Repositorio: https://github.com/SamGaPa/MiNegocio")

    doc.add_heading("8. Seguridad y privacidad", level=1)
    add_bullets(doc, [
        "Contraseñas protegidas mediante hash bcrypt en la API; nunca se guardan en Preferences ni se envían a servicios externos.",
        "Autenticación con JWT temporal. El token se guarda localmente para restaurar sesión, se valida por vencimiento y se elimina al cerrar sesión.",
        "HTTPS para Render, TiDB y APIs externas; TLS estricto en la conexión de la API con TiDB.",
        "CORS restringido a los orígenes previstos; secretos en variables de entorno de Render, no en Ionic ni en Git.",
        "Consentimiento del aviso de privacidad al registrar la cuenta, con información de cámara, fotos, ubicación y notificaciones.",
        "Aislamiento por usuario en servidor y caché local por identificador de cuenta. Las fotos de productos permanecen locales.",
        "Datos locales corruptos se detectan sin sobrescribirse automáticamente.",
    ])

    doc.add_heading("9. APIs de terceros y servicios en la nube", level=1)
    add_table(doc, ["Tipo", "Servicio", "Uso en Mi Negocio", "Datos enviados"], [
        ("API externa", "Frankfurter", "Consulta la tasa USD/MXN; el cálculo se hace localmente.", "Solo el par fijo USD/MXN; no se envía importe ni cuenta."),
        ("API externa", "DiceBear", "Genera un icono determinista para cada producto.", "Identificador del producto; no datos personales."),
        ("API externa", "Resend", "Envía códigos de verificación y recuperación de contraseña.", "Correo destinatario y código temporal."),
        ("Servicio en nube", "Render", "Aloja la API Express mediante HTTPS.", "Solicitudes autenticadas de la aplicación."),
        ("Servicio en nube", "TiDB Cloud", "Guarda usuarios, gastos, productos y movimientos a través de la API.", "Datos del negocio asociados a la cuenta."),
    ], [1.2, 1.3, 2.9, 1.8])
    doc.add_paragraph("Cobertura: se implementaron tres APIs de terceros y dos servicios de nube. Resend también funciona como servicio en la nube de correo transaccional.")

    doc.add_heading("10. Pruebas realizadas", level=1)
    add_bullets(doc, [
        "Pruebas unitarias e integración: 42 pruebas automatizadas aprobadas, incluyendo los casos P01–P14 de gastos, inventario, movimientos, persistencia, fallos de almacenamiento y datos corruptos.",
        "Pruebas de autenticación: registro, verificación por código, inicio de sesión, recuperación y restauración de sesión vigente o vencida.",
        "Pruebas de servicios externos con respuestas simuladas: conversión USD/MXN, respuestas inválidas, errores de red y protección del token frente a APIs externas.",
        "Validación manual: registro y verificación de usuario contra Render/TiDB, notificación local, solicitud de ubicación y compilación/instalación del APK de depuración.",
        "Compilaciones correctas: Angular y Gradle assembleDebug para Android.",
    ])

    doc.add_heading("11. Políticas de permisos móviles", level=1)
    add_table(doc, ["Permiso", "Finalidad", "Cuándo se solicita", "Tratamiento"], [
        ("Cámara", "Tomar una foto de un producto.", "Solo al tocar “Tomar foto”.", "La foto se comprime y conserva localmente; no se envía a la API."),
        ("Ubicación aproximada/GPS", "Mostrar la ciudad actual.", "Solo al tocar “Consultar mi ciudad”.", "No se guardan coordenadas ni se usa ubicación en segundo plano."),
        ("Notificaciones", "Mostrar una notificación local de prueba después de consultar la ciudad.", "Después de consultar la ciudad.", "Aviso local del dispositivo; no requiere servicio push."),
    ], [1.5, 2.0, 1.9, 1.8])
    doc.add_paragraph("El selector de fotos de Android puede permitir elegir una foto concreta sin solicitar acceso total al almacenamiento. Este diseño reduce permisos y respeta el principio de mínimo privilegio.")

    doc.add_heading("12. Publicación y distribución", level=1)
    doc.add_paragraph("La distribución escolar se realiza mediante un APK de depuración generado con Gradle. Antes de instalar una actualización se debe desinstalar o reemplazar la versión anterior si Android lo solicita. Para una publicación real en Google Play faltaría configurar firma de release, ficha de tienda, política de privacidad con responsable y contacto definitivos, y pruebas en más dispositivos.")

    doc.add_heading("13. Conclusión", level=1)
    doc.add_paragraph("Mi Negocio cuenta con una arquitectura separada por capas, autenticación con verificación de correo, sincronización remota por usuario, funciones móviles nativas y servicios externos documentados. El prototipo satisface la evidencia solicitada para APIs, nube y permisos, y conserva una base técnica organizada para futuras mejoras.")

    doc.add_heading("Referencias técnicas", level=1)
    add_bullets(doc, [
        "Capacitor: https://capacitorjs.com/docs",
        "Frankfurter: https://frankfurter.dev",
        "DiceBear: https://www.dicebear.com",
        "Resend: https://resend.com/docs",
        "Render: https://render.com/docs",
        "TiDB Cloud: https://docs.pingcap.com/tidbcloud/",
    ])
    doc.save(OUT / "Mi_Negocio_Documentacion_Actualizada.docx")

def create_speech():
    doc = Document()
    style_document(doc)
    add_title(doc, "Mi Negocio", "English video script — approximately 3 minutes")
    doc.add_paragraph("Use this script while showing the APK on your phone. Speak slowly and naturally. Replace any screen name if your app displays it differently.")
    doc.add_heading("Script", level=1)
    paragraphs = [
        "Hello. My name is [your name], and this is my mobile application called Mi Negocio. It is designed for small business owners who need a simple way to manage expenses, products, and inventory movements from a mobile phone.",
        "First, this is the public welcome screen. A new user can read a short introduction to the application, review the privacy notice, create an account, or log in. During registration, the user enters an email address and a password, accepts the privacy notice, and receives a verification code by email. The email service is Resend. After entering the code, the account is verified and the user can access the protected sections of the app.",
        "Now I am logged in. This is the Home screen. It shows a monthly summary with total expenses, active products, and products with low stock. These values update automatically when the user registers expenses, edits products, or creates inventory movements.",
        "In the Expenses section, the user can register, edit, delete, and filter expenses by month and year. The total is displayed in Mexican pesos. In the Inventory section, the user can add products with a name, category, initial stock, and minimum stock. The app calculates the current stock from the initial stock plus entries minus exits. If the stock reaches the minimum, the app shows a visual alert.",
        "The Inventory section also uses mobile features. The user can take a product photo with the native camera, or choose one secure photo from the gallery. The photo stays on the device and is not sent to the server. Each product can also have an automatic visual icon generated by DiceBear.",
        "In Movements, the user registers product entries and exits. The application does not allow a product to have negative stock. The data is synchronized with my external API. The API was developed with Node.js, Express, and TypeScript. It is deployed on Render, and the database is TiDB Cloud, which is compatible with MySQL.",
        "This project uses three external APIs. Frankfurter provides the USD to Mexican peso exchange rate. DiceBear generates product icons. Resend sends verification and password recovery emails. The app also uses two cloud services: Render for the API and TiDB Cloud for the database.",
        "Finally, I will show the mobile permissions. When I select Consult my city, the app requests approximate location permission and displays the city. It also requests notification permission and immediately shows a local test notification. Camera permission is requested only when the user chooses Take photo. These permissions are explained in the privacy notice.",
        "The session is also persistent. After the user logs in, the app stores a temporary session token locally, but never stores the password. When the application opens again, it restores the valid session and the local user cache. In the Account section, I can open the privacy notice and the About page, which summarizes the technologies, APIs, cloud services, and mobile functions used in this project.",
        "Thank you for watching."
    ]
    for text in paragraphs:
        doc.add_paragraph(text)
    doc.add_heading("Suggested demonstration order", level=1)
    add_numbered(doc, [
        "Welcome screen, privacy notice, login or registration.",
        "Home dashboard, Expenses, Inventory, and Movements.",
        "Take a product photo or select a photo.",
        "Consult city and show the notification permission and notification.",
        "Account, privacy notice, and About page.",
    ])
    doc.save(OUT / "Mi_Negocio_Guion_Video_Ingles.docx")

create_report()
create_speech()
