"""Optional local example generation using Ollama."""
from pathlib import Path
from urllib.request import Request,urlopen
import json,math
site=Path(__file__).resolve().parent/'site'
def call(endpoint,**fields):
    req=Request('http://127.0.0.1:11434/api/'+endpoint,json.dumps(fields).encode(),{'Content-Type':'application/json'})
    with urlopen(req,timeout=180) as r:return json.load(r)
def vectors(texts):
    return call('embed',model='nomic-embed-text',input=texts)['embeddings']
def retrieve(q,facts):
    query,*docs=vectors(['search_query: '+q]+['search_document: '+f[2] for f in facts])
    return sorted(range(len(docs)),key=lambda i:-sum(x*y for x,y in zip(query,docs[i])))[:3]
def generate(prompt,images=None):
    return call('generate',model='qwen3-vl:4b' if images else 'qwen3:8b',prompt=prompt,images=images or [],think=False,stream=False,options={'temperature':0,'num_predict':160})['response'].strip()
if __name__=='__main__':
    f,l=(site/'examples.js').read_text().removeprefix('const facts=').rstrip(';').split(', leads=')
    facts=json.loads(f)
    saved={q:retrieve(q,facts) for q in ['How much vacation can I carry over?','Can I work from home?','What are our core hours?']}
    (site/'search.js').write_text('const saved='+json.dumps(saved)+';')
    print(saved,flush=True)
    drafts={row['id']:generate('Write one short friendly sales follow-up question under 20 words about '+row['topic']+'. No greeting, no signature, no placeholders. Return the question only.') for row in json.loads(l) if row['reason']=='Review'}
    print(drafts)
    (site/'drafts.js').write_text('const drafts='+json.dumps(drafts)+';')
