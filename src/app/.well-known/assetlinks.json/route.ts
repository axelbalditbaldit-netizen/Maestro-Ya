// Vincula la app de Android (Play Store) con este sitio para que abra a pantalla completa.
// ANDROID_SHA256 es la huella pública del certificado de firma (Play Console → Integridad de la app).
export function GET() {
  const huellas = (process.env.ANDROID_SHA256 ?? "").split(",").map((s) => s.trim().toUpperCase()).filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));
  const paquete = process.env.ANDROID_PACKAGE || "com.maestroya.app";
  return Response.json(huellas.length ? [{
    relation: ["delegate_permission/common.handle_all_urls"],
    target: { namespace: "android_app", package_name: paquete, sha256_cert_fingerprints: huellas },
  }] : []);
}
