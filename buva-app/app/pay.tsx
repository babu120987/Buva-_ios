import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { Linking, View } from "react-native";
import { WebView, WebViewMessageEvent } from "react-native-webview";
import { api, API_BASE } from "../src/api";
import { inr } from "../src/format";
import { colors, space } from "../src/theme";
import { Button, Loading, Notice, T } from "../src/ui";

type Params = {
  orderId: string; orderNumber: string; keyId: string; providerOrderId: string;
  amountPaise: string; name: string; email: string; phone: string;
};

// Razorpay's standard web checkout, run inside a WebView. This works in Expo Go and in
// store builds without any native Razorpay SDK. UPI app links are handed to the phone.
const checkoutHtml = (p: Params) => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#fbf8f4;font-family:sans-serif;color:#7b6d68;display:flex;height:100vh;align-items:center;justify-content:center}</style>
<script src="https://checkout.razorpay.com/v1/checkout.js"></script></head>
<body><p>Opening secure payment…</p><script>
  function send(o){ window.ReactNativeWebView.postMessage(JSON.stringify(o)); }
  try {
    var opts = ${JSON.stringify({
      key: p.keyId,
      order_id: p.providerOrderId,
      amount: Number(p.amountPaise),
      currency: "INR",
      name: "BUVA",
      description: `Order ${p.orderNumber}`,
      image: `${API_BASE}/apple-touch-icon.png`,
      prefill: { name: p.name, email: p.email, contact: p.phone },
      theme: { color: colors.plum }
    }).replace(/</g, "\\u003c")};
    opts.handler = function (r) { send({ type: "success", r: r }); };
    opts.modal = { ondismiss: function () { send({ type: "dismissed" }); }, confirm_close: true };
    var rzp = new Razorpay(opts);
    rzp.on("payment.failed", function (e) { send({ type: "failed", message: (e.error && e.error.description) || "Payment failed" }); });
    rzp.open();
  } catch (e) { send({ type: "error", message: String(e && e.message || e) }); }
</script></body></html>`;

export default function Pay() {
  const params = useLocalSearchParams<Params>();
  const [state, setState] = useState<"paying" | "verifying" | "stopped">("paying");
  const [message, setMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const handled = useRef(false);

  const html = useMemo(() => checkoutHtml(params as Params), [params, attempt]);

  const onMessage = async (event: WebViewMessageEvent) => {
    let data: any;
    try { data = JSON.parse(event.nativeEvent.data); } catch { return; }

    if (data.type === "success" && !handled.current) {
      handled.current = true;
      setState("verifying");
      try {
        await api("/payments/razorpay/verify", {
          method: "POST",
          body: {
            orderId: params.orderId,
            razorpayPaymentId: data.r.razorpay_payment_id,
            razorpayOrderId: data.r.razorpay_order_id,
            razorpaySignature: data.r.razorpay_signature
          }
        });
        router.replace({ pathname: "/order/[number]", params: { number: params.orderNumber, method: "razorpay" } });
      } catch (error) {
        // The Razorpay webhook will still confirm a real payment on the server
        setMessage(`${(error as Error).message}. If money was taken, your order will update automatically — check Account → Orders.`);
        setState("stopped");
      }
    } else if (data.type === "dismissed") {
      setMessage("Payment was cancelled. Your order is saved and waiting for payment.");
      setState("stopped");
    } else if (data.type === "failed" || data.type === "error") {
      setMessage(data.message || "Payment failed");
      setState("stopped");
    }
  };

  if (state === "verifying") return <Loading />;

  if (state === "stopped") {
    return (
      <View style={{ flex: 1, padding: space(5), backgroundColor: colors.paper }}>
        <T variant="heading">Order {params.orderNumber}</T>
        <T variant="muted" style={{ marginBottom: space(3) }}>Amount due {inr(Number(params.amountPaise))}</T>
        {message ? <Notice tone="error" text={message} /> : null}
        <Button
          label="Try payment again"
          style={{ marginTop: space(5) }}
          onPress={() => { handled.current = false; setMessage(null); setAttempt((n) => n + 1); setState("paying"); }}
        />
        <Button label="Go to my orders" kind="line" style={{ marginTop: space(3) }} onPress={() => router.replace("/account")} />
      </View>
    );
  }

  return (
    <WebView
      key={attempt}
      originWhitelist={["*"]}
      source={{ html, baseUrl: API_BASE }}
      onMessage={onMessage}
      javaScriptEnabled
      domStorageEnabled
      setSupportMultipleWindows={false}
      startInLoadingState
      renderLoading={() => <Loading />}
      onShouldStartLoadWithRequest={(request) => {
        // UPI apps (upi://, intent://, tez://, phonepe://…) open outside the WebView
        if (!/^(https?|about|data|blob):/i.test(request.url)) {
          Linking.openURL(request.url).catch(() => {});
          return false;
        }
        return true;
      }}
      style={{ backgroundColor: colors.paper }}
    />
  );
}
