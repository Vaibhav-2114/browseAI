import requests
import time

url = 'http://127.0.0.1:8000/api/tasks'
body = {
    'instruction': (
        "open netacad.com, try to go to the login page, i will fil the crediantials ( till then wait) "
        "and open a course. After that you have to visit each section of the course and fully scroll the section till the bottom. "
        "if any video comes in between, you have to watch it fully or if any questions or quizzes comes you have answer it. "
        "After that the last section of each module contains a quiz you have to start and complete that quiz."
    ),
    'model': {'provider': 'ollama', 'model': 'gemma3:4b'},
    'browser': {'headless': True, 'record_video': False}
}

print('posting task...')
r = requests.post(url, json=body, timeout=10)
print('status', r.status_code)
print(r.text)

if r.status_code == 200:
    data = r.json()
    tid = data['id']
    print('task id', tid)
    # poll the task for status a few times
    for i in range(20):
        try:
            t = requests.get(f'http://127.0.0.1:8000/api/tasks/{tid}', timeout=5)
            print('poll', i, t.status_code, t.text)
        except Exception as e:
            print('poll error', e)
        time.sleep(1)
else:
    print('task create failed')
