# Логотип та іконки додатку Shooting Range UA

## 🎯 Концепція дизайну

Додаток використовує тематику стрілецького тиру з яскравою мішенню як головним елементом.

## 📱 Налаштування іконок

### Рекомендовані зображення для іконок:

Вибрано професійні зображення мішеней з Unsplash:

1. **Основна іконка (рекомендовано):**
   - URL: `https://images.unsplash.com/photo-1629122433131-53e850a3a2ce`
   - Опис: Яскрава мішень з стрілами - ідеально для app icon
   - Розмір: 1024x1024px для iOS, 512x512px для Android

2. **Альтернатива (професійна):**
   - URL: `https://images.unsplash.com/photo-1643538034773-3055040a8981`
   - Опис: Професійна мішень з червоно-синіми кольцями
   
3. **Мінімалістична версія:**
   - URL: `https://images.unsplash.com/photo-1761144281580-e3b2c3b5ed32`
   - Опис: Чисті концентричні кола

## 🛠️ Як додати іконки

### Крок 1: Завантажити зображення

```bash
# Перейти в папку assets/images
cd /app/frontend/assets/images

# Завантажити основну іконку (використайте один з URL вище)
curl -o target-original.jpg "https://images.unsplash.com/photo-1629122433131-53e850a3a2ce"
```

### Крок 2: Створити іконки потрібних розмірів

Для Expo потрібні наступні файли:

1. **icon.png** - 1024x1024px (основна іконка для iOS)
2. **adaptive-icon.png** - 1024x1024px (для Android)
3. **splash-icon.png** - 200x200px або більше (для splash screen)
4. **favicon.png** - 48x48px (для web)

### Крок 3: Використати онлайн інструменти

**Варіант 1: App Icon Generator**
- Перейти на https://www.appicon.co/
- Завантажити зображення мішені
- Згенерувати всі потрібні розміри
- Завантажити та розмістити в `/app/frontend/assets/images/`

**Варіант 2: Expo Asset Generator**
```bash
npx expo-asset-generator icon --input target-original.jpg
```

**Варіант 3: ImageMagick (якщо встановлено)**
```bash
# Створити основну іконку
convert target-original.jpg -resize 1024x1024 icon.png

# Створити adaptive icon
convert target-original.jpg -resize 1024x1024 adaptive-icon.png

# Створити splash icon
convert target-original.jpg -resize 200x200 splash-icon.png

# Створити favicon
convert target-original.jpg -resize 48x48 favicon.png
```

### Крок 4: Додати splash screen

Створити файл `splash.png` 1284x2778px з логотипом по центру:

```bash
# Створити splash з темним фоном
convert -size 1284x2778 xc:"#1a1a2e" \
  target-original.jpg -resize 400x400 \
  -gravity center -composite splash.png
```

## 🎨 Кольорова схема додатку

```javascript
const COLORS = {
  primary: '#202447',    // Темно-синій фон
  secondary: '#193B89',  // Синій
  accent: '#6379C2',     // Яскравий синій
  light: '#CAD2F6',      // Світло-синій
  warm: '#5A3E40',       // Теплий акцент
  white: '#FFFFFF',
  background: '#1a1a2e', // Фон splash screen
};
```

## 📋 Структура файлів

```
/app/frontend/assets/images/
├── icon.png              (1024x1024) - Основна іконка iOS
├── adaptive-icon.png     (1024x1024) - Android adaptive icon
├── splash.png           (1284x2778) - Splash screen
├── splash-icon.png      (200x200+)  - Іконка для splash
└── favicon.png          (48x48)     - Web favicon
```

## 🔄 Оновлення іконок в додатку

Після додавання іконок, виконайте:

```bash
# Перезапустити Expo
cd /app/frontend
npx expo start --clear

# Або через supervisor
sudo supervisorctl restart expo
```

## ✅ Перевірка

Іконки з'являться:
- 📱 На головному екрані телефону (після встановлення через Expo Go або build)
- 🌐 У браузері (favicon)
- 💫 При запуску додатку (splash screen)

## 📝 Примітки

- Формат PNG з прозорим фоном працює найкраще
- Для Android adaptive icon використовується квадратна іконка з можливістю обрізання
- Splash screen використовує темний фон (#1a1a2e) для єдиного стилю з додатком
- Bundle identifier: `com.hvoya.shootingrangeua`

## 🎯 Швидкий старт

Для швидкого результату:

1. Відкрийте https://images.unsplash.com/photo-1629122433131-53e850a3a2ce
2. Завантажте зображення
3. Використайте https://www.appicon.co/ для генерації всіх розмірів
4. Замініть файли в `/app/frontend/assets/images/`
5. Перезапустіть Expo

Готово! Ваш додаток тепер має професійний логотип! 🎉
