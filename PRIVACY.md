# PixelMagic Privacy Policy

*Effective: December 5, 2026 · [Türkçe aşağıda](#pixelmagic-gizlilik-politikası)*

PixelMagic is a browser extension that decorates the websites you visit for holidays and special days. It is built to work entirely on your device.

## The short version

- PixelMagic **does not collect, sell or share any personal data.**
- It has **no servers, no analytics, no ads and no tracking.**
- It **makes no network requests** of its own. All artwork and code ship inside the extension.

## What is stored, and where

PixelMagic saves only the choices you make in it, using your browser's built-in extension storage:

| What | Why |
| --- | --- |
| Your settings (on/off, language, animation and density, which effects and occasions are enabled, notification choices) | So PixelMagic behaves the way you set it up |
| Website lists and per-site rules you add (domain names only, e.g. `example.com`) | So decorations run only where you want them |
| Custom special days you add (a name and a date) | So your own days are celebrated |
| Two small markers: the last occasion and week you were notified about | So you are never notified twice about the same thing |

Your settings use the browser's **sync storage**. If you have turned on sync in Chrome, Edge or Firefox, your browser copies these settings between your own devices through your browser account (Google, Microsoft or Mozilla). PixelMagic itself never receives them. If sync is off, they stay on your device.

You can export all of your settings as a file, or reset them, from **Settings → Privacy**. Removing the extension deletes everything it stored.

## What PixelMagic looks at on web pages, and why

To decorate a page without getting in the way, the extension does a few things **locally, in your browser, and never stores or sends the results anywhere**:

- **The site's address.** It reads the domain of the current page (e.g. `github.com`) to apply your allowed and excluded website lists.
- **Where things are on the screen.** It notes the position and size of text, images, videos, links, buttons and form fields that are currently visible, so decorations stay in the empty space around them and snow can settle on top of a video. Only positions are used — never what the text says or what a video shows.
- **Celebration reactions.** When you click something, it reads that button's accessibility label (for example "Like" or "Paylaş") to decide whether to play a small animation. It does not read, record or change what you click on, and the website receives your click exactly as before.

- **Banking and payment pages.** To stay off them, it checks the page's address against a built-in list of banking, payment and government sites, and checks whether the page *has* a card-number, CVV or one-time-code field (or, if you turn it on, a password field). Only the presence of such a field is checked — never what is typed into it.

PixelMagic does not read page content, form entries, passwords or browsing history.

## Permissions

| Permission | Used for |
| --- | --- |
| Access to websites | Drawing decorations on the pages you visit (see above) |
| `storage` | Saving your settings |
| `activeTab` | Showing the current site's status in the toolbar popup |
| `alarms` | Switching themes on the right day and ending a snooze on time |
| `notifications` | Optional notifications when an occasion begins (you can turn these off) |
| `contextMenus` | The right-click menu to turn decorations off for a site or snooze them |

## Links that leave the extension

Only when you choose to: the **Send feedback** button opens a pre-filled issue on GitHub (you see and can edit everything before sending), and the **Rate** button opens the browser's add-on store. Those sites have their own privacy policies.

## Children

PixelMagic collects no data from anyone, including children.

## Changes

If this policy changes, the new version will be published in this file, with the date at the top updated. The project's full history is public on [GitHub](https://github.com/Tamerefe/PixelMagic).

## Contact

Questions or concerns: open an issue at <https://github.com/Tamerefe/PixelMagic/issues>.

---

# PixelMagic Gizlilik Politikası

*Yürürlük tarihi: 5 Aralık 2026*

PixelMagic, ziyaret ettiğin web sitelerini bayramlar ve özel günler için süsleyen bir tarayıcı eklentisidir. Tamamen kendi cihazında çalışacak şekilde tasarlanmıştır.

## Kısaca

- PixelMagic **hiçbir kişisel veri toplamaz, satmaz veya paylaşmaz.**
- **Sunucusu, analiz aracı, reklamı ve takibi yoktur.**
- Kendi başına **hiçbir ağ isteği yapmaz.** Tüm çizimler ve kod eklentinin içinde gelir.

## Neler, nerede saklanır

PixelMagic yalnızca senin içinde yaptığın tercihleri, tarayıcının yerleşik eklenti depolamasını kullanarak saklar:

| Ne | Neden |
| --- | --- |
| Ayarların (açık/kapalı, dil, animasyon ve yoğunluk, hangi efekt ve özel günlerin açık olduğu, bildirim tercihleri) | PixelMagic'in senin ayarladığın gibi davranması için |
| Eklediğin web sitesi listeleri ve siteye özel kurallar (yalnızca alan adları, ör. `ornek.com`) | Süslemelerin yalnızca istediğin yerde çalışması için |
| Eklediğin özel günler (bir ad ve bir tarih) | Kendi günlerinin kutlanması için |
| İki küçük işaret: en son bildirim gönderilen özel gün ve hafta | Aynı şey için asla iki kez bildirim almaman için |

Ayarların tarayıcının **eşitleme depolamasını** kullanır. Chrome, Edge veya Firefox'ta eşitlemeyi açtıysan, tarayıcın bu ayarları kendi hesabın (Google, Microsoft veya Mozilla) üzerinden kendi cihazların arasında kopyalar. PixelMagic bunları hiçbir zaman almaz. Eşitleme kapalıysa ayarlar cihazında kalır.

**Ayarlar → Gizlilik** bölümünden tüm ayarlarını dosya olarak dışa aktarabilir veya sıfırlayabilirsin. Eklentiyi kaldırmak, sakladığı her şeyi siler.

## PixelMagic web sayfalarında neye bakar ve neden

Bir sayfayı yoluna çıkmadan süslemek için eklenti birkaç şeyi **yalnızca tarayıcında, yerel olarak yapar ve sonuçları hiçbir yere kaydetmez ya da göndermez:**

- **Sitenin adresi.** İzin verilen ve hariç tutulan site listelerini uygulamak için geçerli sayfanın alan adını (ör. `github.com`) okur.
- **Ekranda neyin nerede olduğu.** Süslemeler çevredeki boş alanda kalsın ve kar bir videonun üstünde birikebilsin diye, o an görünen metin, resim, video, bağlantı, düğme ve form alanlarının konumuna ve boyutuna bakar. Yalnızca konumlar kullanılır — metnin ne yazdığı ya da videonun ne gösterdiği asla.
- **Kutlama tepkileri.** Bir şeye tıkladığında, küçük bir animasyon oynatıp oynatmayacağına karar vermek için o düğmenin erişilebilirlik etiketini (ör. "Beğen" veya "Share") okur. Neye tıkladığını kaydetmez veya değiştirmez; site tıklamanı her zamanki gibi alır.

- **Banka ve ödeme sayfaları.** Bu sayfalardan uzak durmak için sayfanın adresini yerleşik bir banka, ödeme ve kamu siteleri listesiyle karşılaştırır ve sayfada kart numarası, CVV ya da tek kullanımlık kod alanı (açarsan şifre alanı da) *bulunup bulunmadığına* bakar. Yalnızca böyle bir alanın varlığına bakılır — içine yazılanlara asla.

PixelMagic sayfa içeriğini, form girişlerini, şifreleri veya tarama geçmişini okumaz.

## İzinler

| İzin | Ne için kullanılır |
| --- | --- |
| Web sitelerine erişim | Ziyaret ettiğin sayfalara süsleme çizmek (yukarıya bak) |
| `storage` | Ayarlarını kaydetmek |
| `activeTab` | Açılır pencerede geçerli sitenin durumunu göstermek |
| `alarms` | Temaları doğru günde değiştirmek ve ertelemeyi zamanında bitirmek |
| `notifications` | Bir özel gün başladığında isteğe bağlı bildirimler (kapatılabilir) |
| `contextMenus` | Bir sitede süslemeleri kapatmak veya ertelemek için sağ tık menüsü |

## Eklentiden dışarı çıkan bağlantılar

Yalnızca sen seçtiğinde: **Geri bildirim gönder** düğmesi GitHub'da önceden doldurulmuş bir kayıt açar (göndermeden önce her şeyi görür ve düzenleyebilirsin), **Puan ver** düğmesi tarayıcının eklenti mağazasını açar. Bu sitelerin kendi gizlilik politikaları vardır.

## Çocuklar

PixelMagic, çocuklar dahil hiç kimseden veri toplamaz.

## Değişiklikler

Bu politika değişirse yeni sürümü bu dosyada, en üstteki tarih güncellenerek yayımlanır. Projenin tüm geçmişi [GitHub'da](https://github.com/Tamerefe/PixelMagic) herkese açıktır.

## İletişim

Soruların veya endişelerin için: <https://github.com/Tamerefe/PixelMagic/issues> adresinden bir kayıt aç.
