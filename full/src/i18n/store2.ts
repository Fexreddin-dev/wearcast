import type { Locale } from "./config";

/** Strings added in session 26 (avatar studio, set prices, shop credits, admin reports). Kept short on purpose:
 *  the screen should speak for itself. */
const az = {
  who: { label: "Kimin üçün", m: "Kişi", f: "Qadın", u: "Hər ikisi", k: "Uşaq" },
  wardrobe: { auto: "Paltarlarından yeni dəstlər", tryOn: "Avatarda geyin", save: "Saxla", more: "Daha çox" },
  stylist: { looks: "Mağazaların dəstləri", pieces: "Mağazalarda tək paltar", mine: "Qarderobunda" },
  deal: { set: "Dəst qiyməti", off: "−{n}%", buySet: "Dəsti al", pieces: "Ayrı-ayrı" },
  hero: { prev: "Əvvəlki obraz", next: "Növbəti obraz", pose: "Duruşu dəyiş" },
  avatar: {
    title: "Avatarım", pick: "Avatar seç", make: "Yeni avatar", photo: "Öz şəklin", photoNote: "Şəkil bu cihazda qalır.",
    base: "Hazır avatar", height: "Boy (sm)", weight: "Çəki (kq)", name: "Adı", save: "Saxla", wear: "Dəst geyindir",
    fromWardrobe: "Qarderobdan", fromShops: "Mağazalardan", queued: "Hazırlanır", ready: "Hazırdır", none: "Bu avatar üçün hələ hazır dəst yoxdur.",
    queuedNote: "Bu dəst bu avatarda hazırlanıb yoxlanandan sonra görünəcək.", undress: "Çıxar", shape: "Bədən forması", shapeNote: "Üzsüz forma: yalnız bədən ölçüsünü göstərir.", shapes: { slim: "Arıq", average: "Orta", athletic: "İdmançı", broad: "İri", belly: "Qarınlı", pear: "Armud", hourglass: "Qum saatı", full: "Dolğun" },
  },
  shop: {
    pieces: "Paltarlar", sets: "Dəstlər", avatars: "Avatarlar", credits: "Kredit", creditsLeft: "{n} kredit", noCredits: "Kredit bitib. Bizə yazın, admin əlavə edəcək.",
    pending: "Hesabınız yoxlanılır. Təsdiqdən sonra panel açılacaq.", paused: "Hesab dayandırılıb.", uploadOne: "Paltar yüklə",
    newSet: "Yeni dəst", setPrice: "Dəst qiyməti", sum: "Cəmi", create: "Dəst yarat", pickPieces: "Paltarları seç", noPieces: "Əvvəlcə paltar yüklə.",
    addAvatar: "Avatar əlavə et", kidNote: "Uşaq geyimləri sonra.", setStatus: { making: "Model şəkli hazırlanır", lab: "Bizim yoxlama", on_sale: "Satışda", draft: "Qaralama" },
  },
  admin: {
    overview: "Ümumi baxış", pending: "Təsdiq gözləyir", approve: "Təsdiqlə", credits: "Kredit", used: "İşlənib", left: "Qalıb", add: "Əlavə et",
    byStatus: "Paltarlar", sets: "Dəstlər", gens: "Hazırlanan şəkillər", cost: "Xərc", users: "İstifadəçilər", usersLocal: "lokal rejimdə görünmür",
    localCost: "0 ₼ (bu kompüterdə)", status: "Status", all: "Hamısı", log: "Kredit tarixçəsi", avatars: "Avatarlar", shop: "Mağaza", orders: "Sifarişlər", sum: "Məbləğ",
  },
};
export type XDict = typeof az;

const en: XDict = {
  who: { label: "For", m: "Men", f: "Women", u: "Both", k: "Kids" },
  wardrobe: { auto: "New looks from your clothes", tryOn: "Try on avatar", save: "Save", more: "More" },
  stylist: { looks: "Looks in shops", pieces: "Single pieces in shops", mine: "In your wardrobe" },
  deal: { set: "Set price", off: "−{n}%", buySet: "Buy the set", pieces: "Separately" },
  hero: { prev: "Previous look", next: "Next look", pose: "Change pose" },
  avatar: {
    title: "My avatar", pick: "Choose an avatar", make: "New avatar", photo: "Your photo", photoNote: "The photo stays on this device.",
    base: "Ready avatar", height: "Height (cm)", weight: "Weight (kg)", name: "Name", save: "Save", wear: "Try a look on",
    fromWardrobe: "From wardrobe", fromShops: "From shops", queued: "Being made", ready: "Ready", none: "No ready look for this avatar yet.",
    queuedNote: "This look appears on this avatar after it is made and checked.", undress: "Remove", shape: "Body shape", shapeNote: "A faceless form: it shows only the body size.", shapes: { slim: "Slim", average: "Average", athletic: "Athletic", broad: "Broad", belly: "Round belly", pear: "Pear", hourglass: "Hourglass", full: "Full" },
  },
  shop: {
    pieces: "Garments", sets: "Sets", avatars: "Avatars", credits: "Credits", creditsLeft: "{n} credits", noCredits: "No credits left. Write to us and the admin adds more.",
    pending: "Your account is being checked. The panel opens after approval.", paused: "The account is paused.", uploadOne: "Upload a garment",
    newSet: "New set", setPrice: "Set price", sum: "Total", create: "Create set", pickPieces: "Pick the garments", noPieces: "Upload garments first.",
    addAvatar: "Add an avatar", kidNote: "Kids' clothes come later.", setStatus: { making: "Model picture being made", lab: "Our check", on_sale: "On sale", draft: "Draft" },
  },
  admin: {
    overview: "Overview", pending: "Waiting for approval", approve: "Approve", credits: "Credits", used: "Used", left: "Left", add: "Add",
    byStatus: "Garments", sets: "Sets", gens: "Pictures made", cost: "Cost", users: "Users", usersLocal: "not shown in local mode",
    localCost: "0 ₼ (on this computer)", status: "Status", all: "All", log: "Credit history", avatars: "Avatars", shop: "Shop", orders: "Orders", sum: "Amount",
  },
};

const tr: XDict = {
  who: { label: "Kimin için", m: "Erkek", f: "Kadın", u: "İkisi de", k: "Çocuk" },
  wardrobe: { auto: "Kıyafetlerinden yeni kombinler", tryOn: "Avatarda dene", save: "Kaydet", more: "Daha fazla" },
  stylist: { looks: "Mağazaların kombinleri", pieces: "Mağazalarda tek ürün", mine: "Gardırobunda" },
  deal: { set: "Set fiyatı", off: "−%{n}", buySet: "Seti al", pieces: "Ayrı ayrı" },
  hero: { prev: "Önceki kombin", next: "Sonraki kombin", pose: "Pozu değiştir" },
  avatar: {
    title: "Avatarım", pick: "Avatar seç", make: "Yeni avatar", photo: "Kendi fotoğrafın", photoNote: "Fotoğraf bu cihazda kalır.",
    base: "Hazır avatar", height: "Boy (cm)", weight: "Kilo (kg)", name: "Adı", save: "Kaydet", wear: "Kombin giydir",
    fromWardrobe: "Gardıroptan", fromShops: "Mağazalardan", queued: "Hazırlanıyor", ready: "Hazır", none: "Bu avatar için henüz hazır kombin yok.",
    queuedNote: "Bu kombin bu avatarda hazırlanıp kontrol edildikten sonra görünür.", undress: "Çıkar", shape: "Vücut şekli", shapeNote: "Yüzsüz form: yalnızca vücut ölçüsünü gösterir.", shapes: { slim: "İnce", average: "Orta", athletic: "Atletik", broad: "İri", belly: "Göbekli", pear: "Armut", hourglass: "Kum saati", full: "Dolgun" },
  },
  shop: {
    pieces: "Ürünler", sets: "Setler", avatars: "Avatarlar", credits: "Kredi", creditsLeft: "{n} kredi", noCredits: "Kredi bitti. Bize yazın, yönetici ekler.",
    pending: "Hesabınız inceleniyor. Panel onaydan sonra açılır.", paused: "Hesap durduruldu.", uploadOne: "Ürün yükle",
    newSet: "Yeni set", setPrice: "Set fiyatı", sum: "Toplam", create: "Set oluştur", pickPieces: "Ürünleri seç", noPieces: "Önce ürün yükleyin.",
    addAvatar: "Avatar ekle", kidNote: "Çocuk giyimi daha sonra.", setStatus: { making: "Model fotoğrafı hazırlanıyor", lab: "Bizim kontrol", on_sale: "Satışta", draft: "Taslak" },
  },
  admin: {
    overview: "Genel bakış", pending: "Onay bekliyor", approve: "Onayla", credits: "Kredi", used: "Kullanıldı", left: "Kaldı", add: "Ekle",
    byStatus: "Ürünler", sets: "Setler", gens: "Hazırlanan fotoğraflar", cost: "Maliyet", users: "Kullanıcılar", usersLocal: "yerel modda görünmez",
    localCost: "0 ₼ (bu bilgisayarda)", status: "Durum", all: "Hepsi", log: "Kredi geçmişi", avatars: "Avatarlar", shop: "Mağaza", orders: "Siparişler", sum: "Tutar",
  },
};

export const X: Record<Locale, XDict> = { az, en, tr };
