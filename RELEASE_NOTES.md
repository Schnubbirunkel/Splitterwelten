# 1.30.0

- **HTTPS im Heimnetz ohne Einrichtung:** `https://<server-ip>:8090` funktioniert jetzt direkt. Derselbe Port nimmt HTTP und HTTPS an, der bisherige Weg über einen Proxy läuft unverändert weiter. In ZimaOS kannst du in den App-Einstellungen `https` statt `http` wählen.
- Damit geht die Spracheingabe auch über die lokale Adresse.
- Das Zertifikat ist selbst ausgestellt, deshalb warnt der Browser. „Erweitert“ und „Weiter“ wählen; Chrome und Brave merken sich das etwa eine Woche.
- Wer die App über HTTP öffnet, kommt mit „Zu https wechseln“ direkt auf die sichere Adresse.
