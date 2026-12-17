// Firdavs kitoblari — Android qobig'i.
//
// Ilova ichida kiçik HTTP server işlaydi (127.0.0.1:44318) va saytning
// özini beradi. Nega serverni özimiz köteramiz:
//   · file:// da fetch(), localStorage va xizmatçi (service worker) işlamaydi;
//   · 127.0.0.1 brauzer uçun "xavfsiz manba" — hammasi oddiy saytdagidek işlaydi;
//   · port QAT'IY (44318): manba özgarsa localStorage yöqoladi, ya'ni
//     öqilgan joy, daftar va sözlar ketib qolardi.
//
// Ilova içida yöq fayl (masalan audio) saytdan olib beriladi, şuning uçun
// apk kiçik: kitob va darslar ilovada, audio kerak bölganda yuklanadi.
import "dart:async";
import "dart:io";
import "package:flutter/foundation.dart";
import "package:flutter/material.dart";
import "package:flutter/services.dart";
import "package:webview_flutter/webview_flutter.dart";
import "package:webview_flutter_android/webview_flutter_android.dart";

const int kPort = 44318;
const String kSayt = "https://firdavs-kitoblar-app.vercel.app";
const String kAsos = "assets/web";

/* ---------------- ilova içidagi server ---------------- */

const Map<String, String> _turlar = {
  "html": "text/html; charset=utf-8",
  "js": "text/javascript; charset=utf-8",
  "css": "text/css; charset=utf-8",
  "json": "application/json; charset=utf-8",
  "webmanifest": "application/manifest+json; charset=utf-8",
  "png": "image/png",
  "jpg": "image/jpeg",
  "jpeg": "image/jpeg",
  "svg": "image/svg+xml",
  "ico": "image/x-icon",
  "woff2": "font/woff2",
  "woff": "font/woff",
  "mp3": "audio/mpeg",
  "m4a": "audio/mp4",
  "mp4": "video/mp4",
  "txt": "text/plain; charset=utf-8",
};

String _tur(String yol) {
  final i = yol.lastIndexOf(".");
  if (i < 0) return "application/octet-stream";
  return _turlar[yol.substring(i + 1).toLowerCase()] ??
      "application/octet-stream";
}

class IchkiServer {
  HttpServer? _srv;
  final HttpClient _mijoz = HttpClient()..userAgent = "FirdavsIlova/1.0";

  Future<void> boshla() async {
    if (_srv != null) return;
    _srv = await HttpServer.bind(InternetAddress.loopbackIPv4, kPort,
        shared: true);
    _srv!.listen(_sorov, onError: (e) => debugPrint("server xatosi: $e"));
  }

  Future<void> _sorov(HttpRequest q) async {
    var yol = Uri.decodeComponent(q.uri.path);
    if (yol.endsWith("/")) yol += "index.html";
    if (yol.contains("..")) {
      q.response.statusCode = 400;
      await q.response.close();
      return;
    }
    // Avval ilova içidan qidiramiz.
    if (q.method == "GET" || q.method == "HEAD") {
      try {
        final bayt = await rootBundle.load("$kAsos$yol");
        q.response.statusCode = 200;
        q.response.headers.contentType = ContentType.parse(_tur(yol));
        q.response.headers.set("Cache-Control", "no-cache");
        if (q.method == "GET") {
          q.response.add(bayt.buffer.asUint8List(
              bayt.offsetInBytes, bayt.lengthInBytes));
        }
        await q.response.close();
        return;
      } catch (_) {
        // ilovada yöq — saytdan olamiz
      }
    }
    await _uzat(q, yol);
  }

  // api/, audio/ va ilovada yöq boşqa hamma narsa saytdan olinadi.
  Future<void> _uzat(HttpRequest q, String yol) async {
    final manzil = Uri.parse(kSayt).replace(
        path: yol, query: q.uri.query.isEmpty ? null : q.uri.query);
    try {
      final tashqi = await _mijoz.openUrl(q.method, manzil);
      q.headers.forEach((nom, qiy) {
        final n = nom.toLowerCase();
        if (n == "host" || n == "connection" || n == "content-length") return;
        for (final v in qiy) {
          tashqi.headers.add(nom, v);
        }
      });
      if (q.method != "GET" && q.method != "HEAD") {
        await tashqi.addStream(q);
      }
      final javob = await tashqi.close();
      q.response.statusCode = javob.statusCode;
      javob.headers.forEach((nom, qiy) {
        final n = nom.toLowerCase();
        if (n == "transfer-encoding" || n == "connection" ||
            n == "content-encoding" || n == "content-length") return;
        for (final v in qiy) {
          q.response.headers.add(nom, v);
        }
      });
      await javob.pipe(q.response);
    } catch (e) {
      // Internet yöq — sayt javob bermadi. Sahifa özi "oflayn" deb körsatadi.
      q.response.statusCode = 503;
      q.response.headers.contentType = ContentType.text;
      q.response.write("oflayn");
      await q.response.close();
    }
  }
}

/* ---------------- ilova ---------------- */

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations(
      [DeviceOrientation.portraitUp, DeviceOrientation.portraitDown]);
  await IchkiServer().boshla();
  runApp(const Ilova());
}

class Ilova extends StatelessWidget {
  const Ilova({super.key});
  @override
  Widget build(BuildContext context) {
    return const MaterialApp(
      title: "Firdavs kitoblari",
      debugShowCheckedModeBanner: false,
      home: Oyna(),
    );
  }
}

class Oyna extends StatefulWidget {
  const Oyna({super.key});
  @override
  State<Oyna> createState() => _OynaHolati();
}

class _OynaHolati extends State<Oyna> {
  late final WebViewController _k;
  bool _yuklandi = false;

  @override
  void initState() {
    super.initState();
    _k = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFFFAF7F2))
      ..setNavigationDelegate(NavigationDelegate(
        onPageFinished: (_) {
          if (!_yuklandi && mounted) setState(() => _yuklandi = true);
        },
        onNavigationRequest: (q) {
          // Saytning özi — ilova içida; taşqi havola — brauzerda emas,
          // ilovada oçilmasin deb bloklaymiz (Payme/Click keyin qöşiladi).
          if (q.url.startsWith("http://127.0.0.1:$kPort")) {
            return NavigationDecision.navigate;
          }
          return NavigationDecision.prevent;
        },
      ))
      ..loadRequest(Uri.parse("http://127.0.0.1:$kPort/"));

    final and = _k.platform;
    if (and is AndroidWebViewController) {
      and.setMediaPlaybackRequiresUserGesture(false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (bajarildi, _) async {
        if (bajarildi) return;
        if (await _k.canGoBack()) {
          await _k.goBack();
        } else {
          await SystemNavigator.pop();
        }
      },
      child: Scaffold(
        backgroundColor: const Color(0xFFFAF7F2),
        body: SafeArea(
          child: Stack(children: [
            WebViewWidget(controller: _k),
            if (!_yuklandi)
              const Center(
                  child: CircularProgressIndicator(color: Color(0xFFE85600))),
          ]),
        ),
      ),
    );
  }
}
