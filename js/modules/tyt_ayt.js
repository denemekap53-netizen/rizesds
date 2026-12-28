import { supabaseClient } from '../config.js';

function calcNet(correct, wrong) {
  return Math.max(0, Number((Number(correct || 0) - Number(wrong || 0) / 4).toFixed(2)));
}

export async function renderTytAytModule(container, user) {
  const isAdmin = user.role === 'super_admin';

  container.innerHTML = `
    <div class="module-box">
      <h3>TYT / AYT Modülü</h3>
      <div class="row-between sub-card">
        <div class="seg-group">
          <button type="button" class="seg-btn active" data-type="TYT">TYT</button>
          <button type="button" class="seg-btn" data-type="AYT">AYT</button>
        </div>
        <select id="yks-exam-select"></select>
      </div>

      ${isAdmin ? `
        <form id="yks-exam-form" class="sub-card">
          <h4>Yeni <span id="yks-type-label">TYT</span> Denemesi Ekle</h4>
          <div class="grid-3">
            <input type="text" id="yks-title" placeholder="Deneme Adı (Örn: Türkiye Geneli-1)" required>
            <input type="text" id="yks-year" value="2026-2027" required>
            <button type="submit">Deneme Oluştur</button>
          </div>
        </form>

        <form id="yks-result-form" class="sub-card">
          <h4>Net Girişi (4 Yanlış 1 Doğruyu Götürür)</h4>
          <div class="grid-3">
            <input type="text" id="yks-school-code" placeholder="Kurum Kodu" required>
            <input type="text" id="yks-district" placeholder="İlçe">
            <input type="text" id="yks-student-name" placeholder="Öğrenci Adı Soyadı" required>
          </div>
          <div class="grid-4">
            <input type="number" min="0" id="d1" placeholder="1. Ders D" required>
            <input type="number" min="0" id="y1" placeholder="1. Ders Y" required>
            <input type="number" min="0" id="d2" placeholder="2. Ders D" required>
            <input type="number" min="0" id="y2" placeholder="2. Ders Y" required>
          </div>
          <button type="submit">Neti Kaydet</button>
        </form>
      ` : ''}

      <div class="sub-card">
        <h4>Sonuç Listesi</h4>
        <div id="yks-status" class="muted">Yükleniyor...</div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Öğrenci</th>
                <th>Kurum</th>
                <th>İlçe</th>
                <th>Toplam Net</th>
              </tr>
            </thead>
            <tbody id="yks-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  let currentType = 'TYT';
  const selectEl = container.querySelector('#yks-exam-select');
  const tbodyEl = container.querySelector('#yks-tbody');
  const statusEl = container.querySelector('#yks-status');
  const typeLabelEl = container.querySelector('#yks-type-label');

  async function loadResults() {
    const examId = selectEl.value;
    if (!examId) {
      tbodyEl.innerHTML = '';
      statusEl.textContent = `Henüz ${currentType} denemesi yok.`;
      return;
    }

    let query = supabaseClient
      .from('exam_results')
      .select('id, school_code, district, student_name, total_net')
      .eq('exam_id', examId)
      .order('total_net', { ascending: false });

    if (user.role === 'okul' && user.school_code) {
      query = query.eq('school_code', user.school_code);
    } else if (user.role === 'ilce' && user.district) {
      query = query.eq('district', user.district);
    }

    const { data, error } = await query;
    if (error) {
      statusEl.textContent = 'Hata: ' + error.message;
      return;
    }

    statusEl.textContent = `${data.length} kayıt bulundu.`;
    tbodyEl.innerHTML = data.map((r) => `
      <tr>
        <td>${r.student_name || '-'}</td>
        <td>${r.school_code}</td>
        <td>${r.district || '-'}</td>
        <td><strong>${Number(r.total_net).toFixed(2)}</strong></td>
      </tr>
    `).join('');
  }

  async function loadExams() {
    const { data, error } = await supabaseClient
      .from('exams')
      .select('id, title, academic_year')
      .eq('exam_type', currentType)
      .order('id', { ascending: false });

    if (error) {
      statusEl.textContent = 'Denemeler alınamadı: ' + error.message;
      return;
    }

    selectEl.innerHTML = data.map((e) =>
      `<option value="${e.id}">${e.title} (${e.academic_year})</option>`
    ).join('');
    await loadResults();
  }

  container.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      container.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentType = btn.dataset.type;
      if (typeLabelEl) typeLabelEl.textContent = currentType;
      await loadExams();
    });
  });

  selectEl.addEventListener('change', loadResults);

  const examForm = container.querySelector('#yks-exam-form');
  if (examForm) {
    examForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = container.querySelector('#yks-title').value.trim();
      const academic_year = container.querySelector('#yks-year').value.trim();
      const { error } = await supabaseClient
        .from('exams')
        .insert({ exam_type: currentType, title, academic_year });

      if (error) return alert('Deneme eklenemedi: ' + error.message);
      examForm.reset();
      container.querySelector('#yks-year').value = '2026-2027';
      await loadExams();
    });
  }

  const resForm = container.querySelector('#yks-result-form');
  if (resForm) {
    resForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const exam_id = Number(selectEl.value);
      if (!exam_id) return alert('Önce bir deneme seçin.');

      const net1 = calcNet(container.querySelector('#d1').value, container.querySelector('#y1').value);
      const net2 = calcNet(container.querySelector('#d2').value, container.querySelector('#y2').value);
      const total_net = Number((net1 + net2).toFixed(2));

      const { error } = await supabaseClient.from('exam_results').insert({
        exam_id,
        school_code: container.querySelector('#yks-school-code').value.trim(),
        district: container.querySelector('#yks-district').value.trim() || null,
        student_name: container.querySelector('#yks-student-name').value.trim(),
        total_net,
        score: total_net,
        details: { net1, net2 }
      });

      if (error) return alert('Sonuç kaydedilemedi: ' + error.message);
      resForm.reset();
      await loadResults();
    });
  }

  await loadExams();
}