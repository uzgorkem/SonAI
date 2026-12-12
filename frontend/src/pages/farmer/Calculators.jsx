import { useEffect, useState } from 'react'
import { Calculator, Info, Save } from 'lucide-react'
import { calcApi, fieldsApi } from '../../api/services'
import { Button, Card, Input, PageTitle, Select, Tabs, useLoad, useToast } from '../../components/ui'
import { fmtNum } from '../../constants'

const FERTILIZERS = [
  { name: 'Üre (%46 N)', N: 46, P: 0, K: 0 },
  { name: 'Amonyum Sülfat (%21 N)', N: 21, P: 0, K: 0 },
  { name: 'Amonyum Nitrat (%33 N)', N: 33, P: 0, K: 0 },
  { name: 'CAN (%26 N)', N: 26, P: 0, K: 0 },
  { name: 'DAP (18-46-0)', N: 18, P: 46, K: 0 },
  { name: '20-20-0', N: 20, P: 20, K: 0 },
  { name: '15-15-15', N: 15, P: 15, K: 15 },
  { name: 'TSP (%42 P₂O₅)', N: 0, P: 42, K: 0 },
  { name: 'Potasyum Sülfat (%50 K₂O)', N: 0, P: 0, K: 50 },
]
const NUTRIENT = { N: 'Azot (N)', P: 'Fosfor (P₂O₅)', K: 'Potasyum (K₂O)' }

/** Girdiler değiştikçe hesabı sunucuya gönderir (300 ms gecikmeyle). */
function useLiveCalc(fn, input, valid) {
  const [res, setRes] = useState({ data: null, error: null })
  useEffect(() => {
    if (!valid) { setRes({ data: null, error: null }); return }
    const t = setTimeout(() => fn(input).then((r) => setRes({ data: r.data, msg: r.message, error: null })).catch((e) => setRes({ data: null, error: e.message })), 300)
    return () => clearTimeout(t)
  }, [JSON.stringify(input), valid]) // eslint-disable-line react-hooks/exhaustive-deps
  return res
}

const Big = ({ label, value, unit, accent }) => (
  <div className={`rounded-2xl p-4 ${accent ? 'bg-forest-800 text-white' : 'bg-forest-50 text-forest-900'}`}>
    <p className={`text-sm font-semibold ${accent ? 'text-forest-100' : 'text-stone-700'}`}>{label}</p>
    <p className="text-3xl font-extrabold">{value}<span className="ml-1 text-lg font-bold">{unit}</span></p>
  </div>
)

function Seedling() {
  const toast = useToast()
  const fields = useLoad(fieldsApi.list)
  const [v, setV] = useState({ area: '1', areaUnit: 'dekar', rowSpacingCm: '70', plantSpacingCm: '40', wastePercent: '10' })
  const [fieldId, setFieldId] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const input = { ...v, area: +v.area, rowSpacingCm: +v.rowSpacingCm, plantSpacingCm: +v.plantSpacingCm, wastePercent: +v.wastePercent }
  const valid = input.area > 0 && input.rowSpacingCm > 0 && input.plantSpacingCm > 0 && input.wastePercent >= 0
  const { data, error } = useLiveCalc(calcApi.seedlings, input, valid)

  const save = async () => {
    setSaving(true)
    try { const r = await calcApi.seedlings({ ...input, saveToFieldId: +fieldId }); toast(r.message) } catch (e) { toast(e.message, 'error') } finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Input label="Arazi alanı" type="number" inputMode="decimal" value={v.area} onChange={set('area')} />
          <Select label="Birim" value={v.areaUnit} onChange={set('areaUnit')}><option value="dekar">dekar</option><option value="m2">m²</option></Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Sıra arası" hint="(cm)" type="number" inputMode="decimal" value={v.rowSpacingCm} onChange={set('rowSpacingCm')} />
          <Input label="Sıra üzeri" hint="(cm)" type="number" inputMode="decimal" value={v.plantSpacingCm} onChange={set('plantSpacingCm')} />
        </div>
        <Input label="Fire payı" hint="(%)" type="number" inputMode="decimal" value={v.wastePercent} onChange={set('wastePercent')} />
      </Card>
      {error && <p className="font-semibold text-red-800">{error}</p>}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Big label="Net fide" value={fmtNum(data.netSeedlings)} unit="adet" />
            <Big label="Fire dahil toplam" value={fmtNum(data.totalSeedlings)} unit="adet" accent />
          </div>
          <p className="text-stone-700">m² başına {fmtNum(data.plantsPerM2, 2)} bitki · toplam {fmtNum(data.areaM2)} m² · fire {fmtNum(data.wasteSeedlings)} adet</p>
          {fields.data?.length > 0 && (
            <Card className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <Select label="Sonucu arazi notuna kaydet" value={fieldId} onChange={(e) => setFieldId(e.target.value)} className="flex-1">
                <option value="">Arazi seçin…</option>
                {fields.data.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.crop})</option>)}
              </Select>
              <Button variant="outline" disabled={!fieldId} loading={saving} onClick={save}><Save className="size-5" />Kaydet</Button>
            </Card>
          )}
        </>
      )}
    </div>
  )
}

function Fertilizer() {
  const [mode, setMode] = useState('area')
  const [a, setA] = useState({ areaDecare: '10', kgPerDecare: '20' })
  const [n, setN] = useState({ areaDecare: '10', nutrient: 'N', fert: 0, nutrientKgPerDecare: '8', nutrientPercent: '46' })

  const areaIn = { areaDecare: +a.areaDecare, kgPerDecare: +a.kgPerDecare, bagKg: 50 }
  const areaRes = useLiveCalc(calcApi.fertArea, areaIn, mode === 'area' && areaIn.areaDecare > 0 && areaIn.kgPerDecare > 0)
  const nutIn = { areaDecare: +n.areaDecare, nutrientKgPerDecare: +n.nutrientKgPerDecare, nutrientPercent: +n.nutrientPercent, bagKg: 50 }
  const nutRes = useLiveCalc(calcApi.fertNutrient, nutIn, mode === 'nutrient' && nutIn.areaDecare > 0 && nutIn.nutrientKgPerDecare > 0 && nutIn.nutrientPercent > 0)

  const pickFert = (idx, nutrient = n.nutrient) => setN({ ...n, nutrient, fert: idx, nutrientPercent: String(FERTILIZERS[idx][nutrient] || '') })
  const options = FERTILIZERS.map((f, i) => ({ ...f, i })).filter((f) => f[n.nutrient] > 0)

  return (
    <div className="space-y-4">
      <Tabs value={mode} onChange={setMode} tabs={[{ value: 'area', label: 'Alan bazlı' }, { value: 'nutrient', label: 'Saf besin (N-P-K)' }]} />
      {mode === 'area' ? (
        <>
          <Card className="grid grid-cols-2 gap-3">
            <Input label="Alan" hint="(dekar)" type="number" inputMode="decimal" value={a.areaDecare} onChange={(e) => setA({ ...a, areaDecare: e.target.value })} />
            <Input label="Önerilen miktar" hint="(kg/da)" type="number" inputMode="decimal" value={a.kgPerDecare} onChange={(e) => setA({ ...a, kgPerDecare: e.target.value })} />
          </Card>
          {areaRes.error && <p className="font-semibold text-red-800">{areaRes.error}</p>}
          {areaRes.data && (
            <div className="grid grid-cols-2 gap-3">
              <Big label="Toplam gübre" value={fmtNum(areaRes.data.totalKg, 1)} unit="kg" />
              <Big label="50 kg'lık çuval" value={areaRes.data.bags} unit="çuval" accent />
            </div>
          )}
        </>
      ) : (
        <>
          <Card className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(NUTRIENT).map(([k, label]) => (
                <button key={k} onClick={() => pickFert(FERTILIZERS.findIndex((f) => f[k] > 0), k)}
                  className={`min-h-12 rounded-xl border-2 font-bold ${n.nutrient === k ? 'border-forest-800 bg-forest-800 text-white' : 'border-stone-400'}`}>{label}</button>
              ))}
            </div>
            <Select label="Gübre" value={n.fert} onChange={(e) => pickFert(+e.target.value)}>
              {options.map((f) => <option key={f.i} value={f.i}>{f.name}</option>)}
            </Select>
            <div className="grid grid-cols-3 gap-3">
              <Input label="Alan" hint="(da)" type="number" value={n.areaDecare} onChange={(e) => setN({ ...n, areaDecare: e.target.value })} />
              <Input label="Hedef saf" hint="(kg/da)" type="number" value={n.nutrientKgPerDecare} onChange={(e) => setN({ ...n, nutrientKgPerDecare: e.target.value })} />
              <Input label="Oran" hint="(%)" type="number" value={n.nutrientPercent} onChange={(e) => setN({ ...n, nutrientPercent: e.target.value })} />
            </div>
          </Card>
          {nutRes.error && <p className="font-semibold text-red-800">{nutRes.error}</p>}
          {nutRes.data && (
            <div className="grid grid-cols-2 gap-3">
              <Big label="Dekara gübre" value={fmtNum(nutRes.data.fertilizerKgPerDecare, 1)} unit="kg/da" />
              <Big label={`Toplam (${nutRes.data.bags} çuval)`} value={fmtNum(nutRes.data.totalKg, 1)} unit="kg" accent />
            </div>
          )}
        </>
      )}
      <p className="flex items-start gap-2 rounded-xl border-2 border-soil-500 bg-soil-100 p-3 font-semibold text-soil-700">
        <Info className="mt-0.5 size-5 shrink-0" /> Toprak analizi ve uzman mühendis önerisine göre uygulayınız.
      </p>
    </div>
  )
}

export default function Calculators() {
  const [tab, setTab] = useState('seed')
  return (
    <div>
      <PageTitle icon={Calculator} title="Hesaplama" />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'seed', label: 'Fide' }, { value: 'fert', label: 'Gübre' }]} />
      {tab === 'seed' ? <Seedling /> : <Fertilizer />}
    </div>
  )
}
