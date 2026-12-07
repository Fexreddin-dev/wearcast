import type { Locale } from "./config";

export type Doc = "help" | "privacy" | "terms" | "refund";
export const DOCS: Doc[] = ["help", "privacy", "terms", "refund"];

type Page = { title: string; parts: [string, string][] };

/** Short, plain texts. Draft wording: to be checked before the public launch. */
const az: Record<Doc, Page> = {
  help: { title: "Yardım", parts: [
    ["Necə alım?", "Dəstə bax, hər əşyanın ölçüsünü seç və səbətə at. Səbətdə adını və telefonunu yaz: sifariş birbaşa mağazaya gedir, mağaza səninlə əlaqə saxlayır."],
    ["Ödəniş saytdadırmı?", "Xeyr. Ödəniş və çatdırılma mağaza ilə razılaşdırılır. Sayt pul götürmür."],
    ["Qarderobum nədir?", "Öz paltarlarını və bəyəndiyin dəstləri saxladığın yerdir. Paltar əlavə edəndə uyğun kombinlər özü yaranır."],
    ["Əlaqə", "Sualın varsa, aşağıdakı dəstək ünvanına yaz."],
  ] },
  privacy: { title: "Məxfilik", parts: [
    ["Nəyi saxlayırıq", "Qarderobun və səbətin bu cihazda saxlanır. Sifariş göndərəndə adın və telefonun yalnız həmin mağazaya çatdırılır."],
    ["Şəkillər", "Qarderoba əlavə etdiyin şəkil bu cihazdan çıxmır. Mağazaların yüklədiyi şəkillər yalnız paltarın model üzərində şəklini hazırlamaq üçün istifadə olunur."],
    ["Silmə", "Qarderobdan çıxardığın hər şey bu cihazdan silinir. Hesab silinəndə ona aid məlumatlar həmişəlik silinir."],
  ] },
  terms: { title: "Şərtlər", parts: [
    ["Xidmət", "WearCast mağazaların dəstlərini model üzərində göstərir və sifarişi mağazaya ötürür. Satıcı mağazanın özüdür."],
    ["Qiymət və stok", "Qiyməti və stoku mağaza yazır. Stoku bitən ölçü avtomatik gizlənir."],
    ["Şəkillər", "Model üzərindəki şəkil paltarın necə görünəcəyini göstərir; rəng və ölçü real paltardan bir qədər fərqli ola bilər."],
  ] },
  refund: { title: "Qaytarma", parts: [
    ["Mağaza qaydası", "Paltarın qaytarılması və dəyişdirilməsi aldığın mağazanın qaydası ilə olur. Sifariş zamanı mağazadan soruş."],
    ["Bizim rolumuz", "Problem olsa, dəstək ünvanına yaz: mağaza ilə əlaqəni qurmağa kömək edək."],
  ] },
};

const en: Record<Doc, Page> = {
  help: { title: "Help", parts: [
    ["How do I buy?", "Open a look, choose a size for each piece and add it to your bag. In the bag, enter your name and phone: the order goes straight to the shop, and the shop contacts you."],
    ["Do I pay on the site?", "No. Payment and delivery are agreed with the shop. The site takes no money."],
    ["What is My wardrobe?", "A place for your own clothes and the looks you like. When you add a garment, matching looks appear by themselves."],
    ["Contact", "Questions? Write to the support address below."],
  ] },
  privacy: { title: "Privacy", parts: [
    ["What we keep", "Your wardrobe and bag are kept on this device. When you send an order, your name and phone go only to that shop."],
    ["Photos", "A photo you add to your wardrobe never leaves this device. Photos uploaded by shops are used only to make the on-model picture of that garment."],
    ["Deleting", "Anything you remove from your wardrobe is deleted from this device. When an account is deleted, its data is deleted for good."],
  ] },
  terms: { title: "Terms", parts: [
    ["The service", "WearCast shows shops' looks on a model and passes your order to the shop. The seller is the shop itself."],
    ["Prices and stock", "The shop sets prices and stock. A size that runs out is hidden automatically."],
    ["Pictures", "The on-model picture shows how the garment looks; colour and fit may differ slightly from the real garment."],
  ] },
  refund: { title: "Refunds", parts: [
    ["Shop rules", "Returns and exchanges follow the rules of the shop you bought from. Ask the shop when you order."],
    ["Our part", "If something goes wrong, write to support and we will help you reach the shop."],
  ] },
};

const tr: Record<Doc, Page> = {
  help: { title: "Yardım", parts: [
    ["Nasıl alırım?", "Kombini aç, her parça için beden seç ve sepete at. Sepette adını ve telefonunu yaz: sipariş doğrudan mağazaya gider, mağaza seninle iletişime geçer."],
    ["Ödeme sitede mi?", "Hayır. Ödeme ve teslimat mağazayla kararlaştırılır. Site para almaz."],
    ["Gardırobum nedir?", "Kendi kıyafetlerini ve beğendiğin kombinleri sakladığın yer. Kıyafet eklediğinde uygun kombinler kendiliğinden oluşur."],
    ["İletişim", "Sorun mu var? Aşağıdaki destek adresine yaz."],
  ] },
  privacy: { title: "Gizlilik", parts: [
    ["Ne saklıyoruz", "Gardırobun ve sepetin bu cihazda saklanır. Sipariş gönderdiğinde adın ve telefonun yalnızca o mağazaya iletilir."],
    ["Fotoğraflar", "Gardıroba eklediğin fotoğraf bu cihazdan çıkmaz. Mağazaların yüklediği fotoğraflar yalnızca o ürünün model üzerindeki görselini hazırlamak için kullanılır."],
    ["Silme", "Gardıroptan çıkardığın her şey bu cihazdan silinir. Hesap silindiğinde verileri kalıcı olarak silinir."],
  ] },
  terms: { title: "Koşullar", parts: [
    ["Hizmet", "WearCast mağazaların kombinlerini model üzerinde gösterir ve siparişi mağazaya iletir. Satıcı mağazanın kendisidir."],
    ["Fiyat ve stok", "Fiyatı ve stoku mağaza belirler. Stoğu biten beden otomatik gizlenir."],
    ["Görseller", "Model üzerindeki görsel ürünün nasıl durduğunu gösterir; renk ve kalıp gerçek üründen biraz farklı olabilir."],
  ] },
  refund: { title: "İade", parts: [
    ["Mağaza kuralı", "İade ve değişim, aldığın mağazanın kurallarına göre yapılır. Sipariş verirken mağazaya sor."],
    ["Bizim rolümüz", "Bir sorun olursa destek adresine yaz, mağazaya ulaşmana yardım edelim."],
  ] },
};

const all: Record<Locale, Record<Doc, Page>> = { az, en, tr };
export const legal = (l: Locale, d: Doc) => (all[l] ?? en)[d];
