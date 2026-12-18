from pathlib import Path
from zipfile import ZipFile
from urllib.request import urlretrieve
import pandas as pd, numpy as np, json
from sklearn.ensemble import RandomForestRegressor
root=Path(__file__).resolve().parent
source=root/'data/source.zip'
source.parent.mkdir(exist_ok=True)
if not source.exists():urlretrieve('https://archive.ics.uci.edu/static/public/352/online+retail.zip',source)
with ZipFile(source) as z,z.open('Online Retail.xlsx') as f:
    d=pd.read_excel(f,usecols=['StockCode','Description','InvoiceDate','Quantity','UnitPrice','InvoiceNo'])
d=d[(d.Quantity>0)&(d.UnitPrice>0)&(~d.InvoiceNo.astype(str).str.startswith('C'))&d.StockCode.astype(str).str.fullmatch('[0-9]{5}[A-Z]?')].copy()
d['sku']=d.StockCode.astype(str)
d['week']=(d.InvoiceDate-pd.Timestamp('2010-12-06')).dt.days//7
d=d[d.week.between(0,51)]
train=d[d.week<40]
items=train.sku.value_counts().head(24).index
v=d.groupby(['sku','week']).Quantity.sum().unstack().reindex(index=items,columns=range(52)).fillna(0).values
def x(t):return np.c_[v[:,t-6:t],v[:,t-4:t].mean(1),v[:,t-6:t].std(1)]
model=RandomForestRegressor(n_estimators=180,min_samples_leaf=6,random_state=15)
model.fit(np.vstack([x(t) for t in range(6,40)]),v[:,6:40].T.flatten())
p=np.stack([model.predict(x(t)) for t in range(40,53)],axis=1).round().astype(int)
out=[]
for i,s in enumerate(items):
    out.append(dict(sku=s,name=train[train.sku==s].Description.mode()[0].strip().title(),sales=v[i].astype(int).tolist(),forecast=p[i].tolist()))
(root/'site/stock.js').write_text('const stock='+json.dumps(out)+';',encoding='utf8')
for a in [p[:,:12],v[:,39:51],np.stack([v[:,t-4:t].mean(1) for t in range(40,52)],axis=1)]:
    print(np.abs(a-v[:,40:]).mean())
