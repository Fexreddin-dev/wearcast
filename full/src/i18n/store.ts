import type { Locale } from "./config";
import { X, type XDict } from "./store2";

const az = {
  nav: { looks: "Dəstlər", shops: "Mağazalar", wardrobe: "Qarderobum", stylist: "Stilist", forShops: "Mağazalar üçün", cart: "Səbət", signIn: "Daxil ol", menu: "Menyu", close: "Bağla", skip: "Əsas məzmuna keç" },
  home: {
    title: "Geyin. Bax. Al.",
    lead: "Bakı mağazalarının hazır dəstləri, model üzərində. Bəyəndiyini bir toxunuşla səbətə at.",
    cta: "Dəstlərə bax",
    cta2: "Qarderobum",
    newest: "Ən yeni dəstlər",
    all: "Hamısı",
    places: "Hara gedirsən?",
    shops: "Mağazalar",
    wardrobeT: "Öz qarderobun",
    wardrobeS: "Öz paltarların və dəstlərin, bir yerdə.",
    forShopsT: "Mağazanız var?",
    forShopsS: "Paltarlarınızı model üzərində göstərək. Yalnız təsdiqlənən hər paltara görə ödəyirsiniz.",
    forShopsCta: "Bizə yazın",
  },
  look: {
    items: "əşya", total: "Cəmi", addAll: "Hamısını səbətə at", add: "Səbətə", added: "Səbətdə", size: "Ölçü", pickSize: "Ölçü seç",
    toWardrobe: "Qarderoba əlavə et", inWardrobe: "Qarderobunda", scene: "Dəst", onModel: "Model üzərində", motionSoon: "",
    why: "Niyə bu dəst", shop: "Mağaza", delivery: "Çatdırılma", demo: "Nümunə", notFound: "Bu dəst tapılmadı.", similar: "Bənzər dəstlər",
    open: "Dəstə bax", buy: "Al",
  },
  filters: { place: "Yer", season: "Mövsüm", price: "Qiymət", who: "Kim üçün", any: "Hamısı", men: "Kişi", women: "Qadın", upTo: "{n} ₼-a qədər", weather: "Havaya görə seç", weatherOn: "Havaya görə: {t}°", weatherOff: "Söndür", weatherFail: "Hava bilinmədi, ən yenilər göstərilir.", none: "Bu seçimə uyğun dəst yoxdur.", reset: "Süzgəci sıfırla", count: "{n} dəst" },
  occ: { work: "İş", casual: "Gəzinti", wedding: "Toy, ziyafət", school: "Universitet", sport: "İdman", travel: "Səyahət" },
  season: { spring: "Yaz", summer: "Yay", autumn: "Payız", winter: "Qış" },
  kind: { top: "Köynək və üst", bottom: "Şalvar və ətək", outer: "Pencək və palto", dress: "Don", shoes: "Ayaqqabı" },
  bottomM: "Şalvar",
  cart: {
    title: "Səbət", empty: "Səbət boşdur.", browse: "Dəstlərə bax", remove: "Sil", perShop: "Sifariş mağazaya gedir. Ödəniş və çatdırılma mağaza ilə razılaşdırılır.",
    name: "Adınız", phone: "Telefon", note: "Qeyd (istəyə bağlı)", send: "Sifarişi göndər", sent: "Sifariş mağazaya göndərildi. Mağaza sizinlə əlaqə saxlayacaq.",
    fail: "Göndərilmədi. Bir az sonra yenidən yoxlayın.", notLive: "Sifariş göndərmə hələ qoşulmayıb.", invalid: "Ad və telefonu yazın.", sizeNeeded: "Ölçü seçilməyib",
  },
  wardrobe: {
    title: "Qarderobum", items: "Paltarlarım", looks: "Dəstlərim", add: "Paltar əlavə et", addHint: "Mağazadakı paltarı “Qarderoba əlavə et” ilə də gətirə bilərsən.",
    emptyItems: "Hələ paltar yoxdur.", emptyLooks: "Hələ dəst yoxdur.", combos: "Bu paltarlarla düzülə bilən dəstlər", combosNone: "Dəst üçün üst və alt paltar lazımdır.",
    weather: "Havaya görə məsləhət", weatherHint: "Saxladığın dəstlərdən bu günə uyğununu seç.", today: "Bu gün {t}°", best: "Bu günə uyğun", tooWarm: "Bu gün üçün qalındır", tooLight: "Bu gün üçün nazikdir",
    whatWith: "Nə ilə geyinim?", demoNote: "Nümunə: saytı göstərmək üçün qoyulub, sonra silinəcək.", remove: "Çıxar", photo: "Şəkil", name: "Adı", kindQ: "Növü", save: "Əlavə et", localOnly: "Paltarların bu cihazda saxlanır.", newCombo: "Yeni dəst", saveCombo: "Dəsti saxla", saved: "Saxlanıldı",
    scenePending: "Model üzərində şəkil hazırlanıb yoxlanandan sonra görünəcək.",
  },
  stylist: {
    title: "Stilist", lead: "Paltarını seç və ya yaz: hara gedirsən?", desc: "Stilistdən soruş: bu paltarla işə, toya və ya səfərə nə geyinim? Cavab qarderobundan və Bakı mağazalarından gəlir.", ask: "Soruş", placeholder: "Məs.: bu sviterlə toya nə geyinim?", pick: "Paltar seç (istəyə bağlı)",
    fromWardrobe: "Qarderobunda var", fromShops: "Mağazada", nothing: "Uyğun bir şey tapılmadı. Başqa yer və ya paltar seç.", rules: "Cavab yalnız həqiqətən mövcud paltarlardan seçilir.",
    for: "{occ} üçün",
  },
  forShops: {
    title: "Mağazalar üçün", lead: "Paltarlarınız real model üzərində, çəkilişsiz. Yalnız uğurla hazırlanıb təsdiqlədiyiniz hər paltara görə ödəyirsiniz. Satışdan faiz yoxdur.",
    s1t: "Bizə yazın", s1: "Qısa tanışlıqdan sonra mağaza hesabınızı biz açırıq.",
    s2t: "Dəst yükləyin", s2: "Hər paltarın ön şəkli kifayətdir. Qalan məlumatı sistem özü yazır, yalnız əmin olmadığını soruşur.",
    s3t: "Yoxlayın və satın", s3: "Şəkil bizim yoxlamadan keçir, siz təsdiqləyirsiniz, dəst satışa çıxır. Sifariş birbaşa sizə gəlir.",
    contact: "Əlaqə", panel: "Mağaza paneli",
  },
  panel: {
    title: "Mağaza paneli", upload: "Dəst yüklə", single: "Tək paltar", bulk: "Toplu yükləmə", list: "Yükləmələr", stepItems: "Dəstin əşyaları", addItem: "Əşya əlavə et",
    front: "Ön şəkil", back: "Arxa", detail: "Yaxın detal", required: "məcburi", recommended: "tövsiyə", sizes: "Ölçülər və say", price: "Qiymət (₼)", material: "Material", optional: "istəyə bağlı",
    setName: "Dəstin adı", submit: "Yoxlamaya göndər", next: "Növbəti dəst", draft: "Qaralama saxlanıldı", sending: "Göndərilir…", sent: "Göndərildi. Sistem məlumatı özü yazır.",
    guide: "Çəkiliş qaydası", guide1: "Paltar düz səthdə və ya asılqanda, bütövlükdə", guide2: "Gün işığı, kölgəsiz", guide3: "Düymə, cib, yaxa aydın görünsün", guide4: "Əyri, qatlanmış, adam əynində şəkil yox",
    who: "Kim yükləyir", byShop: "Mağaza özü", byTeam: "Komandamız mağaza adından", approve: "Təsdiqlə", needPhoto: "Yeni şəkil lazımdır", reason: "Səbəb", askUnsure: "Sistem əmin deyil:",
    noShop: "Mağaza hesabı yoxdur. Hesabı admin açır.", notLive: "Yükləmə hələ yalnız yerli rejimdə işləyir.",
    st: { draft: "Qaralama", checking: "Sistem yoxlayır", making: "Şəkil hazırlanır", lab: "Bizim yoxlama", shop_review: "Sizin təsdiqiniz", on_sale: "Satışda", rejected: "Rədd", need_photo: "Yeni şəkil lazımdır" },
  },
  admin: {
    title: "Admin", shops: "Mağazalar", newShop: "Mağaza aç", name: "Ad", city: "Şəhər", open: "Aç", pause: "Dayandır", resume: "Davam etdir", discount: "Endirim %",
    queue: "Yükləmə növbəsi", orders: "Sifarişlər", approved: "Təsdiqlənmiş paltar", approve: "Satışa burax", reject: "Rədd et", reason: "Səbəb", none: "Boşdur.", local: "Yerli rejim: məlumat bu kompüterdədir.",
    sponsored: "Sponsorlu yer (gələcək)", sponsoredNote: "Reklam yalnız süzgəcə uyğun nəticələr içində, “Sponsorlu” yazısı ilə.", legacy: "Köhnə admin (gözləmə siyahısı, xərc həddi)", lab: "Lab-da yoxla",
  },
  common: { demoBanner: "Nümunə məzmun: adlar və qiymətlər uydurmadır.", back: "Geri", loading: "Yüklənir…", error: "Xəta baş verdi.", retry: "Yenidən", privacy: "Məxfilik", terms: "Şərtlər", refund: "Qaytarma", help: "Yardım", support: "Dəstək", rights: "Bütün hüquqlar qorunur.", notFound: "Səhifə tapılmadı", garments: "Paltarlar", home: "Ana səhifə", theme: "Rejim", lang: "Dil" },
};

type BaseDict = typeof az;
export type StoreDict = BaseDict & { x: XDict };

const en: BaseDict = {
  nav: { looks: "Looks", shops: "Shops", wardrobe: "My wardrobe", stylist: "Stylist", forShops: "For shops", cart: "Bag", signIn: "Sign in", menu: "Menu", close: "Close", skip: "Skip to content" },
  home: {
    title: "Wear it. See it. Buy it.",
    lead: "Ready looks from Baku shops, shown on a real model. Like one? Add it to your bag in one tap.",
    cta: "See the looks", cta2: "My wardrobe", newest: "Newest looks", all: "See all", places: "Where are you going?", shops: "Shops",
    wardrobeT: "Your own wardrobe", wardrobeS: "Your own clothes and looks, in one place.",
    forShopsT: "Have a shop?", forShopsS: "We show your clothes on a model. You pay only for each garment that is made and approved.", forShopsCta: "Write to us",
  },
  look: { items: "pcs", total: "Total", addAll: "Add all to bag", add: "Add", added: "In bag", size: "Size", pickSize: "Choose a size", toWardrobe: "Add to wardrobe", inWardrobe: "In your wardrobe", scene: "Set", onModel: "On the model", motionSoon: "", why: "Why this look", shop: "Shop", delivery: "Delivery", demo: "Sample", notFound: "This look was not found.", similar: "Similar looks", open: "See the look", buy: "Buy" },
  filters: { place: "Place", season: "Season", price: "Price", who: "For", any: "All", men: "Men", women: "Women", upTo: "Up to {n} ₼", weather: "Pick by weather", weatherOn: "By weather: {t}°", weatherOff: "Turn off", weatherFail: "Weather unavailable, showing the newest.", none: "No looks match this choice.", reset: "Reset filters", count: "{n} looks" },
  occ: { work: "Work", casual: "Casual", wedding: "Wedding, party", school: "University", sport: "Sport", travel: "Travel" },
  season: { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" },
  kind: { top: "Top", bottom: "Bottom", outer: "Outerwear", dress: "Dress", shoes: "Shoes" },
  bottomM: "Trousers",
  cart: { title: "Bag", empty: "Your bag is empty.", browse: "See the looks", remove: "Remove", perShop: "The order goes to the shop. Payment and delivery are agreed with the shop.", name: "Your name", phone: "Phone", note: "Note (optional)", send: "Send order", sent: "Order sent to the shop. They will contact you.", fail: "Not sent. Please try again later.", notLive: "Sending orders is not connected yet.", invalid: "Please enter your name and phone.", sizeNeeded: "No size chosen" },
  wardrobe: { title: "My wardrobe", items: "My clothes", looks: "My looks", add: "Add a garment", addHint: "You can also bring a shop garment with “Add to wardrobe”.", emptyItems: "No clothes yet.", emptyLooks: "No looks yet.", combos: "Looks you can make with these clothes", combosNone: "A look needs a top and a bottom.", weather: "Weather advice", weatherHint: "Pick the saved look that suits today.", today: "Today {t}°", best: "Right for today", tooWarm: "Too warm for today", tooLight: "Too light for today", whatWith: "What goes with this?", demoNote: "Sample: shown to present the site, will be removed.", remove: "Remove", photo: "Photo", name: "Name", kindQ: "Type", save: "Add", localOnly: "Your clothes are kept on this device.", newCombo: "New look", saveCombo: "Save look", saved: "Saved", scenePending: "The on-model picture appears after it is made and checked." },
  stylist: { title: "Stylist", lead: "Pick a garment or type: where are you going?", desc: "Ask the stylist what to wear with a garment for work, a wedding or a trip. Answers use clothes from your wardrobe and Baku shops.", ask: "Ask", placeholder: "E.g. what goes with this sweater for a wedding?", pick: "Pick a garment (optional)", fromWardrobe: "In your wardrobe", fromShops: "In shops", nothing: "Nothing suitable found. Try another place or garment.", rules: "Answers use only clothes that really exist.", for: "For {occ}" },
  forShops: { title: "For shops", lead: "Your clothes on a real model, no photo shoot. You pay only for each garment that is made and you approve. No commission on sales.", s1t: "Write to us", s1: "After a short call we open your shop account.", s2t: "Upload a look", s2: "A front photo of each piece is enough. The system writes the rest and only asks what it is unsure about.", s3t: "Check and sell", s3: "The picture passes our check, you approve, the look goes on sale. Orders come straight to you.", contact: "Contact", panel: "Shop panel" },
  panel: { title: "Shop panel", upload: "Upload a look", single: "Single garment", bulk: "Bulk upload", list: "Uploads", stepItems: "Pieces of the look", addItem: "Add a piece", front: "Front photo", back: "Back", detail: "Close-up", required: "required", recommended: "recommended", sizes: "Sizes and stock", price: "Price (₼)", material: "Material", optional: "optional", setName: "Look name", submit: "Send for checking", next: "Next look", draft: "Draft saved", sending: "Sending…", sent: "Sent. The system fills in the details.", guide: "Photo rules", guide1: "Garment flat or on a hanger, fully visible", guide2: "Daylight, no harsh shadows", guide3: "Buttons, pockets and collar clearly visible", guide4: "No crooked, folded or worn-on-a-person photos", who: "Uploaded by", byShop: "The shop", byTeam: "Our team for the shop", approve: "Approve", needPhoto: "New photo needed", reason: "Reason", askUnsure: "The system is unsure:", noShop: "No shop account. The admin opens it.", notLive: "Uploading works in local mode only for now.", st: { draft: "Draft", checking: "System check", making: "Picture being made", lab: "Our check", shop_review: "Your approval", on_sale: "On sale", rejected: "Rejected", need_photo: "New photo needed" } },
  admin: { title: "Admin", shops: "Shops", newShop: "Open a shop", name: "Name", city: "City", open: "Open", pause: "Pause", resume: "Resume", discount: "Discount %", queue: "Upload queue", orders: "Orders", approved: "Approved garments", approve: "Put on sale", reject: "Reject", reason: "Reason", none: "Empty.", local: "Local mode: data is on this computer.", sponsored: "Sponsored slot (future)", sponsoredNote: "Ads only inside results that match the filter, labelled “Sponsored”.", legacy: "Old admin (waiting list, spending cap)", lab: "Check in Lab" },
  common: { demoBanner: "Sample content: names and prices are invented.", back: "Back", loading: "Loading…", error: "Something went wrong.", retry: "Retry", privacy: "Privacy", terms: "Terms", refund: "Refunds", help: "Help", support: "Support", rights: "All rights reserved.", notFound: "Page not found", garments: "Garments", home: "Home", theme: "Theme", lang: "Language" },
};

const tr: BaseDict = {
  nav: { looks: "Kombinler", shops: "Mağazalar", wardrobe: "Gardırobum", stylist: "Stilist", forShops: "Mağazalar için", cart: "Sepet", signIn: "Giriş", menu: "Menü", close: "Kapat", skip: "İçeriğe geç" },
  home: {
    title: "Giy. Bak. Al.", lead: "Bakü mağazalarının hazır kombinleri, model üzerinde. Beğendiğini tek dokunuşla sepete at.", cta: "Kombinlere bak", cta2: "Gardırobum", newest: "En yeni kombinler", all: "Tümü", places: "Nereye gidiyorsun?", shops: "Mağazalar",
    wardrobeT: "Kendi gardırobun", wardrobeS: "Kendi kıyafetlerin ve kombinlerin, bir arada.", forShopsT: "Mağazanız mı var?", forShopsS: "Kıyafetlerinizi model üzerinde gösterelim. Yalnızca onaylanan her ürün için ödersiniz.", forShopsCta: "Bize yazın",
  },
  look: { items: "parça", total: "Toplam", addAll: "Hepsini sepete at", add: "Sepete", added: "Sepette", size: "Beden", pickSize: "Beden seç", toWardrobe: "Gardıroba ekle", inWardrobe: "Gardırobunda", scene: "Set", onModel: "Model üzerinde", motionSoon: "", why: "Neden bu kombin", shop: "Mağaza", delivery: "Teslimat", demo: "Örnek", notFound: "Bu kombin bulunamadı.", similar: "Benzer kombinler", open: "Kombine bak", buy: "Al" },
  filters: { place: "Yer", season: "Mevsim", price: "Fiyat", who: "Kimin için", any: "Tümü", men: "Erkek", women: "Kadın", upTo: "{n} ₼'ye kadar", weather: "Havaya göre seç", weatherOn: "Havaya göre: {t}°", weatherOff: "Kapat", weatherFail: "Hava alınamadı, en yeniler gösteriliyor.", none: "Bu seçime uygun kombin yok.", reset: "Filtreyi sıfırla", count: "{n} kombin" },
  occ: { work: "İş", casual: "Gezinti", wedding: "Düğün, davet", school: "Üniversite", sport: "Spor", travel: "Seyahat" },
  season: { spring: "İlkbahar", summer: "Yaz", autumn: "Sonbahar", winter: "Kış" },
  kind: { top: "Gömlek ve üst", bottom: "Pantolon ve etek", outer: "Ceket ve mont", dress: "Elbise", shoes: "Ayakkabı" },
  bottomM: "Pantolon",
  cart: { title: "Sepet", empty: "Sepetin boş.", browse: "Kombinlere bak", remove: "Sil", perShop: "Sipariş mağazaya gider. Ödeme ve teslimat mağazayla kararlaştırılır.", name: "Adınız", phone: "Telefon", note: "Not (isteğe bağlı)", send: "Siparişi gönder", sent: "Sipariş mağazaya gönderildi. Mağaza sizinle iletişime geçecek.", fail: "Gönderilemedi. Biraz sonra tekrar deneyin.", notLive: "Sipariş gönderme henüz bağlı değil.", invalid: "Ad ve telefonu yazın.", sizeNeeded: "Beden seçilmedi" },
  wardrobe: { title: "Gardırobum", items: "Kıyafetlerim", looks: "Kombinlerim", add: "Kıyafet ekle", addHint: "Mağazadaki ürünü “Gardıroba ekle” ile de getirebilirsin.", emptyItems: "Henüz kıyafet yok.", emptyLooks: "Henüz kombin yok.", combos: "Bu kıyafetlerle yapılabilecek kombinler", combosNone: "Kombin için üst ve alt gerekir.", weather: "Havaya göre öneri", weatherHint: "Kayıtlı kombinlerden bugüne uygun olanı seç.", today: "Bugün {t}°", best: "Bugüne uygun", tooWarm: "Bugün için kalın", tooLight: "Bugün için ince", whatWith: "Bununla ne giyeyim?", demoNote: "Örnek: siteyi göstermek için kondu, sonra silinecek.", remove: "Çıkar", photo: "Fotoğraf", name: "Adı", kindQ: "Türü", save: "Ekle", localOnly: "Kıyafetlerin bu cihazda saklanır.", newCombo: "Yeni kombin", saveCombo: "Kombini kaydet", saved: "Kaydedildi", scenePending: "Model üzerindeki fotoğraf hazırlanıp kontrol edildikten sonra görünür." },
  stylist: { title: "Stilist", lead: "Bir kıyafet seç ya da yaz: nereye gidiyorsun?", desc: "Stiliste sor: bu kıyafetle iş, düğün ya da gezi için ne giyilir? Cevaplar gardırobundan ve Bakü mağazalarından.", ask: "Sor", placeholder: "Örn.: bu kazakla düğüne ne giyeyim?", pick: "Kıyafet seç (isteğe bağlı)", fromWardrobe: "Gardırobunda var", fromShops: "Mağazada", nothing: "Uygun bir şey bulunamadı. Başka yer ya da kıyafet seç.", rules: "Cevap yalnızca gerçekten var olan kıyafetlerden seçilir.", for: "{occ} için" },
  forShops: { title: "Mağazalar için", lead: "Kıyafetleriniz gerçek model üzerinde, çekimsiz. Yalnızca hazırlanıp onayladığınız her ürün için ödersiniz. Satıştan komisyon yok.", s1t: "Bize yazın", s1: "Kısa bir tanışmadan sonra mağaza hesabınızı biz açarız.", s2t: "Kombin yükleyin", s2: "Her parçanın ön fotoğrafı yeterli. Gerisini sistem yazar, yalnızca emin olmadığını sorar.", s3t: "Kontrol edin ve satın", s3: "Fotoğraf kontrolümüzden geçer, siz onaylarsınız, kombin satışa çıkar. Sipariş doğrudan size gelir.", contact: "İletişim", panel: "Mağaza paneli" },
  panel: { title: "Mağaza paneli", upload: "Kombin yükle", single: "Tek ürün", bulk: "Toplu yükleme", list: "Yüklemeler", stepItems: "Kombinin parçaları", addItem: "Parça ekle", front: "Ön fotoğraf", back: "Arka", detail: "Yakın detay", required: "zorunlu", recommended: "önerilir", sizes: "Bedenler ve adet", price: "Fiyat (₼)", material: "Malzeme", optional: "isteğe bağlı", setName: "Kombin adı", submit: "Kontrole gönder", next: "Sonraki kombin", draft: "Taslak kaydedildi", sending: "Gönderiliyor…", sent: "Gönderildi. Sistem bilgileri kendisi yazar.", guide: "Çekim kuralları", guide1: "Ürün düz zeminde veya askıda, tamamı görünsün", guide2: "Gün ışığı, sert gölge yok", guide3: "Düğme, cep ve yaka net görünsün", guide4: "Eğri, katlanmış veya üzerinde giyilmiş fotoğraf yok", who: "Kim yüklüyor", byShop: "Mağaza", byTeam: "Ekibimiz mağaza adına", approve: "Onayla", needPhoto: "Yeni fotoğraf gerekli", reason: "Neden", askUnsure: "Sistem emin değil:", noShop: "Mağaza hesabı yok. Hesabı yönetici açar.", notLive: "Yükleme şimdilik yalnızca yerel modda çalışır.", st: { draft: "Taslak", checking: "Sistem kontrolü", making: "Fotoğraf hazırlanıyor", lab: "Bizim kontrol", shop_review: "Sizin onayınız", on_sale: "Satışta", rejected: "Reddedildi", need_photo: "Yeni fotoğraf gerekli" } },
  admin: { title: "Yönetim", shops: "Mağazalar", newShop: "Mağaza aç", name: "Ad", city: "Şehir", open: "Aç", pause: "Durdur", resume: "Devam ettir", discount: "İndirim %", queue: "Yükleme kuyruğu", orders: "Siparişler", approved: "Onaylanan ürün", approve: "Satışa çıkar", reject: "Reddet", reason: "Neden", none: "Boş.", local: "Yerel mod: veriler bu bilgisayarda.", sponsored: "Sponsorlu alan (gelecek)", sponsoredNote: "Reklam yalnızca filtreye uyan sonuçlar içinde, “Sponsorlu” etiketiyle.", legacy: "Eski yönetim (bekleme listesi, harcama sınırı)", lab: "Lab'da kontrol et" },
  common: { demoBanner: "Örnek içerik: adlar ve fiyatlar uydurmadır.", back: "Geri", loading: "Yükleniyor…", error: "Bir hata oluştu.", retry: "Tekrar", privacy: "Gizlilik", terms: "Koşullar", refund: "İade", help: "Yardım", support: "Destek", rights: "Tüm hakları saklıdır.", notFound: "Sayfa bulunamadı", garments: "Kıyafetler", home: "Ana sayfa", theme: "Tema", lang: "Dil" },
};

const all: Record<Locale, BaseDict> = { az, en, tr };
export const getStore = (l: Locale): StoreDict => ({ ...(all[l] ?? en), x: X[l] ?? X.en });
/** A garment's kind as a label: men's bottoms are only trousers, so they do not read "trousers and skirts". */
export const kindName = (t: BaseDict, kind: keyof BaseDict["kind"], gender?: string) => (kind === "bottom" && gender === "m" ? t.bottomM : t.kind[kind]);
export const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
