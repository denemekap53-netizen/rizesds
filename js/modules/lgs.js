import { supabaseClient } from '../config.js';

const LGS_BASE_SCORE = 194.765;
// Örnek katsayılar (ihtiyaca göre kolayca güncellenebilir)
const LGS_WEIGHTS = {
  turkce: 4.348,
  matematik: 4.212,
  fen: 4.056,
  inkilap: 1.666,
  din: 1.899,
  ingilizce: 1.507
};

function calcNet(correct, wrong) {
  const net = Number(correct || 0) - Number(wrong || 0) / 3;
  return Math.max(0, Number(net.toFixed(2)));
}

function calcLgsScore(nets) {
  const weighted =
    nets.turkce * LGS_WEIGHTS.turkce +
    nets.matematik * LGS_WEIGHTS.matematik +
    nets.fen * LGS_WEIGHTS.fen +
    nets.inkilap * LGS_WEIGHTS.inkilap +
    nets.din * LGS_WEIGHTS.din +
    nets.ingilizce * LGS_WEIGHTS.ingilizce;
  return Number(Math.min(500, LGS_BASE_SCORE + weighted).toFixed(3));
}

export async function renderLgsModule(container, user) {
  const isAdmin = user.role === 'super_admin';

  container.innerHTML = `
    <div class="module-box">
      <h3>LGS Modülü</h3>
      <p class="muted">Taban puan: <strong>194,765</strong></p>

      ${isAdmin ? `
        <form id="lgs-exam-form" class="sub-card">
          <h4>Yeni LGS Sınavı Ekle</h4>
          <div class="grid-3">
            <input type="text" id="lgs-title" placeholder="Deneme Adı (Örn: LGS-1)" required>
            <input type="text" id="lgs-year" value="2026-2027" required>
            <button type="submit">Sınav Oluştur</button>
          </div>
        </form>
      ` : ''}

      <div class="sub-card">
        <div class="row-between">
          <h4>Sınav Seç</h4>
          <select id="lgs-exam-select"></select>
        </div>
      </div>

      ${isAdmin ? `
        <form id="lgs-result-form" class="sub-card">
          <h4>Hızlı Sonuç Girişi</h4>
          <div class="grid-3">
            <input type="text" id="lgs-school-code" placeholder="Kurum Kodu (Örn: 530001)" required>
            <input type="text" id="lgs-district" placeholder="İlçe (Örn: Merkez)">
            <input type="text" id="lgs-student-name" placeholder="Öğrenci Adı Soyadı" required>
          </div>
          <div class="grid-6">
            <input type="number" step="1" min="0" max="20" id="lgs-tr-d" placeholder="TR D" required>
            <input type="number" step="1" min="0" max="20" id="lgs-tr-y" placeholder="TR Y" required>
            <input type="number" step="1" min="0" max="20" id="lgs-mat-d" placeholder="MAT D" required>
            <input type="number" step="1" min="0" max="20" id="lgs-mat-y" placeholder="MAT Y" required>
            <input type="number" step="1" min="0" max="20" id="lgs-fen-d" placeholder="FEN D" required>
            <input type="number" step="1" min="0" max="20" id="lgs-fen-y" placeholder="FEN Y" required>
          </div>
          <button type="submit">Kaydet ve Puanla</button>
        </form>
      ` : ''}

      <div class="sub-card">
        <h4>Sonuç Listesi</h4>
        <div id="lgs-status" class="muted">Yükleniyor...</div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Öğrenci</th>
                <th>Kurum</th>
                <th>İlçe</th>
                <th>Toplam Net</th>
                <th>LGS Puanı</th>
              </tr>
            </thead>
            <tbody id="lgs-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  const selectEl = container.querySelector('#lgs-exam-select');
  const tbodyEl = container.querySelector('#lgs-tbody');
  const statusEl = container.querySelector('#lgs-status');

  async function loadResults() {
    const examId = selectEl.value;
    if (!examId) {
      tbodyEl.innerHTML = '';
      statusEl.textContent = 'Henüz LGS sınavı yok.';
      return;
    }

    let query = supabaseClient
      .from('exam_results')
      .select('id, school_code, district, student_name, total_net, score')
      .eq('exam_id', examId)
      .order('score', { ascending: false });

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
        <td>${Number(r.total_net).toFixed(2)}</td>
        <td><strong>${Number(r.score).toFixed(3)}</strong></td>
      </tr>
    `).join('');
  }

  async function loadExams() {
    const { data, error } = await supabaseClient
      .from('exams')
      .select('id, title, academic_year')
      .eq('exam_type', 'LGS')
      .order('id', { ascending: false });

    if (error) {
      statusEl.textContent = 'Sınavlar alınamadı: ' + error.message;
      return;
    }

    selectEl.innerHTML = data.map((e) =>
      `<option value="${e.id}">${e.title} (${e.academic_year})</option>`
    ).join('');

    await loadResults();
  }

  selectEl.addEventListener('change', loadResults);

  const examForm = container.querySelector('#lgs-exam-form');
  if (examForm) {
    examForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = container.querySelector('#lgs-title').value.trim();
      const academic_year = container.querySelector('#lgs-year').value.trim();
      const { error } = await supabaseClient
        .from('exams')
        .insert({ exam_type: 'LGS', title, academic_year });

      if (error) {
        alert('Sınav eklenemedi: ' + error.message);
        return;
      }
      examForm.reset();
      container.querySelector('#lgs-year').value = '2026-2027';
      await loadExams();
    });
  }

  const resForm = container.querySelector('#lgs-result-form');
  if (resForm) {
    resForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const exam_id = Number(selectEl.value);
      if (!exam_id) return alert('Önce bir LGS sınavı seçin.');

      const nets = {
        turkce: calcNet(container.querySelector('#lgs-tr-d').value, container.querySelector('#lgs-tr-y').value),
        matematik: calcNet(container.querySelector('#lgs-mat-d').value, container.querySelector('#lgs-mat-y').value),
        fen: calcNet(container.querySelector('#lgs-fen-d').value, container.querySelector('#lgs-fen-y').value),
        inkilap: 0,
        din: 0,
        ingilizce: 0
      };

      const total_net = Number((nets.turkce + nets.matematik + nets.fen).toFixed(2));
      const score = calcLgsScore(nets);

      const { error } = await supabaseClient.from('exam_results').insert({
        exam_id,
        school_code: container.querySelector('#lgs-school-code').value.trim(),
        district: container.querySelector('#lgs-district').value.trim() || null,
        student_name: container.querySelector('#lgs-student-name').value.trim(),
        total_net,
        score,
        details: { nets }
      });

      if (error) {
        alert('Sonuç kaydedilemedi: ' + error.message);
        return;
      }
      resForm.reset();
      await loadResults();
    });
  }

  await loadExams();
}
