# Yayın rehberi (Türkçe)

Bu klasör, PixelMagic'i mağazalara ve GitHub'a çıkarmak için gereken her şeyi içerir.

| Dosya | İçerik |
| --- | --- |
| [LISTING.md](LISTING.md) | Mağaza metinleri (TR/EN açıklamalar, kategori, izin gerekçeleri, gizlilik soruları) — kopyala, yapıştır |
| [AMO_REVIEWER_NOTES.md](AMO_REVIEWER_NOTES.md) | Firefox incelemecisine not (derleme talimatları) |
| [github-release-v1.1.0.md](github-release-v1.1.0.md) | GitHub Release açıklaması |
| `images/en`, `images/tr` | 1280×800 ekran görüntüleri, 440×280 tanıtım görseli, 1400×560 büyük görsel |
| `shots/` | Görselleri üreten sayfa (`npm run store:images` ile yeniden oluşturulur) |

## 1. Paketleri hazırla

```
npm run package
```

`release/` klasöründe Chrome, Firefox ve kaynak kodu zip'leri ile `SHA256SUMS.txt` oluşur. Kaynak zip'i son commit'ten üretilir; önce commit et.

## 2. Chrome Web Store

1. <https://chrome.google.com/webstore/devconsole> adresinden geliştirici hesabı aç (tek seferlik 5 USD).
2. **Yeni öğe** → `release/pixelmagic-chrome-v1.1.0.zip` dosyasını yükle.
3. **Mağaza girişi:** LISTING.md'deki ad, kısa ve ayrıntılı açıklama, kategori. Türkçe için dili ekleyip Türkçe metinleri gir.
4. **Görseller:** `images/en/1…5` (ekran görüntüleri), `promo-tile-440x280.png`, `marquee-1400x560.png`. Türkçe giriş için `images/tr/`.
5. **Gizlilik uygulamaları:** LISTING.md'deki tek amaç, izin gerekçeleri, "uzak kod yok", veri türlerinden hiçbiri, üç onay kutusu ve gizlilik politikası bağlantısı.
6. **İncelemeye gönder.** Tüm sitelere erişen eklentiler daha ayrıntılı incelenir; birkaç gün sürebilir.

## 3. Microsoft Edge Add-ons

1. <https://partner.microsoft.com/dashboard/microsoftedge> adresinden ücretsiz hesap aç.
2. Aynı Chrome zip'ini yükle; açıklamaları ve görselleri tekrar kullan.

## 4. Firefox (addons.mozilla.org)

1. <https://addons.mozilla.org/developers/> adresinden ücretsiz hesap aç.
2. **Submit a New Add-on** → "On this site" → `release/pixelmagic-firefox-v1.1.0.zip`.
3. Kaynak kodu sorulduğunda **Evet** → `release/pixelmagic-source-v1.1.0.zip`.
4. **Notes to Reviewer** alanına AMO_REVIEWER_NOTES.md'deki metni yapıştır.
5. Eklenti kimliği `pixelmagic@pixelmagic.app` ilk yüklemede kalıcı olur.

## 5. GitHub Release

```
git push --follow-tags
```

Sonra GitHub'da **Releases → Draft a new release** → etiket `v1.1.0` → açıklamaya `github-release-v1.1.0.md` içeriğini yapıştır → `release/` klasöründeki üç zip'i ve `SHA256SUMS.txt`'yi ekle → **Publish release**.

## Mağazalar yayına girdikten sonra

`src/lib/platform.ts` içindeki `STORE_URL` şu an mağazada "PixelMagic" araması yapıyor; gerçek mağaza sayfası bağlantılarıyla değiştir ve bir yama sürümü çıkar (`npm version patch`).
