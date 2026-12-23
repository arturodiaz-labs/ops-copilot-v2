import type { Frame, Language } from "./port.ts";

const foreign = /^(java|javax|jakarta|jdk|sun|com\.sun|kotlin|org\.springframework|org\.apache|org\.hibernate|org\.aspectj|org\.eclipse|io\.undertow|ch\.qos|com\.fasterxml|com\.zaxxer|com\.mysql|org\.postgresql|io\.netty|io\.lettuce|io\.micrometer|io\.opentelemetry|reactor|feign|redis\.clients|net\.bytebuddy)\./;

export const javaSpring: Language = {
  name: "java-spring",
  confidence: "alta",
  frames(text) {
    const calls: Frame[] = [...text.matchAll(/\bat (?:[\w.$@-]+\/{1,2})*([\w.$]+)\.([\w$<>]+)\((\w+\.(?:java|kt)):(\d+)\)/g)]
      .filter(([, type]) => !foreign.test(type))
      .map(([, type, method, file, line]) => ({ symbol: `${type}.${method}`, path: [...type.split(".").slice(0, -1), file].join("/"), line: Number(line) }));
    if (calls.length) return calls.slice(0, 8);
    return [...text.matchAll(/\[((?:[a-z]\w*\.)+)([A-Z]\w+):(\d+)\]/g)]
      .filter(([, pkg]) => !/^(o\.s|o\.a|o\.h|org\.springframework|org\.apache)\./.test(pkg))
      .map(([, pkg, type, line]) => ({ symbol: pkg + type, path: `${type}.java`, line: Number(line) }));
  },
  config: /src\/main\/resources\/(application|bootstrap)(-(prod|production))?\.(properties|ya?ml)$/,
  injection: {
    "SQLSyntaxErrorException, BadSqlGrammarException": "inyección SQL",
    "SpelEvaluationException, TemplateProcessingException": "inyección de plantillas o expresiones",
    "SAXParseException": "XXE",
    "InvalidClassException, ClassNotFoundException con clases ajenas": "deserialización insegura",
    "SignatureException, MalformedJwtException": "JWT manipulado",
  },
  failures: [
    { type: "máquina virtual", pattern: /OutOfMemoryError|StackOverflowError|GC overhead|unable to create (?:new )?native thread/, discard_if: "es un solo pod o un solo request muy grande" },
    { type: "red", pattern: /UnknownHostException|NoRouteToHostException|ConnectException|Connection refused|Connection reset|SocketException/, discard_if: "un solo destino falla: es ese destino, no la red" },
    { type: "configuración o credenciales", pattern: /SSLHandshakeException|CertificateException|Access denied for user|BeanCreationException|Could not resolve placeholder/, discard_if: "ya ocurría antes de la ventana" },
    { type: "base de datos", pattern: /Deadlock found|Lock wait timeout|Too many connections|Communications link failure|Data truncation/, discard_if: "la consulta que falla no está en el flujo afectado" },
    { type: "código", pattern: /NullPointerException|IndexOutOfBounds|ClassCastException|NumberFormatException|IllegalStateException|ConcurrentModification|LazyInitializationException|MismatchedInputException/, discard_if: "el error nace de una respuesta vacía o rara de otro servicio que ya fallaba" },
  ],
};
