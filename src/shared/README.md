# Ortak oyun parçaları

Örnek bağlantı için `src/games/atilim/index.tsx` ve `game.ts` dosyalarına bakın.

- `settings.ts` içindeki `useSettings()` React bileşenini güncel tutar. Motor içinde `getSettings()`, değişiklik için `updateSettings({ sound: false })` kullanın. `sound`, `vibration` ve `reducedMotion` değerleri `salon:settings` altında saklanır. Depolama kapalıysa değişiklikler sayfa yenilenene kadar kalır.
- `feedback.ts` içindeki `sound('start')` çağrısını doğrudan başlatma tıklamasında veya tuşunda yapın. Diğer efektler `hit`, `error`, `score`, `end`, `record`. İsabet ve can kaybında `vibrate('hit')` veya `vibrate('error')` çağırın. İki yardımcı da ayarı kendisi kontrol eder.
- `records.ts` içindeki `readRecord(key)` mevcut rekoru okur. Tur sonunda bir kez `const { record, isNew } = saveRecord(key, score)` çağırıp sonucu saklayın. Eşitlik rekor sayılmaz. `resetRecords()` yalnızca listedeki rekorları siler ve kalıcı silme başarılıysa `true` döner.

## Ekranlar

Açılış ekranı `GameMenu`'dür. Adı, açıklamayı, tuşları ve afişi `src/games/catalog.ts` ile `Poster.tsx`'ten alır. Enter başlatır, Esc çıkar.

```tsx
<GameMenu game="atilim" record={readRecord(recordKey)} onStart={start} onExit={onExit}>
  <Choice label="Mod" value={mode} options={[['classic', 'Klasik'], ['ordered', 'Sıralı']]} onChange={setMode}/>
</GameMenu>
```

`screens.tsx` bileşenlerini oyunun kapsayıcısında gösterin. Renkleri `style={theme('oyun-adı')}` ile, düğme yerini oyun stilinde `.salon-pause` ile ayarlayabilirsiniz.

```tsx
<PauseControl key={round} onPause={pause} onRestart={start} onExit={onExit}/>
<ResultScreen score={score} record={record} isNew={isNew}
  stats={{ 'En uzun zincir': best }} onRestart={start} onExit={onExit}/>
```

İlkini yalnızca tur sürerken, ikincisini tur bitince gösterin. Her yeniden başlatmada `round` değerini artırın. Sabit bir `pause(paused: boolean)` işlevi verin. Duraklatırken döngüyü, sayaçları ve girdileri durdurun, devam ederken zaman farkını sıfırlayın. Bileşen Esc, P, sekme gizleme, ses düğmesi ve 3-2-1 sayımını yönetir. Harf yazılan oyunlarda `letterKey={false}` verin; P o zaman duraklatmaz. Sonuç ekranları Enter ile tekrar oynatır, Esc ile çıkar; oyunlarda bu tuşları ayrıca dinlemeyin.

İki kişilik oyunlarda sonuç için `<VersusResult winner="1. oyuncu kazandı" stats={...} onRestart={start} onExit={onExit}/>` kullanın; rekor tutulmaz.
