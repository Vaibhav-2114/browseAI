import requests
import json

tid = '2c14e292-c21b-486f-9ce2-57ad00d6467c'
url = f'http://127.0.0.1:8000/api/tasks/{tid}/events.json'
print('fetching', url)
r = requests.get(url, timeout=10)
print('status', r.status_code)
try:
    events = r.json()
    print(json.dumps(events, indent=2))
except Exception as e:
    print('error parsing', e)
    print(r.text)
