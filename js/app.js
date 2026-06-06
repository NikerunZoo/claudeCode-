(function () {
  'use strict';

  // ===== State =====
  var currentType = 'expense';
  var records = [];

  // ===== DOM 引用 =====
  var totalIncomeEl = document.getElementById('total-income');
  var totalExpenseEl = document.getElementById('total-expense');
  var balanceEl = document.getElementById('balance');
  var recordsListEl = document.getElementById('records-list');
  var emptyHintEl = document.getElementById('empty-hint');
  var formErrorEl = document.getElementById('form-error');
  var globalErrorEl = document.getElementById('global-error');
  var amountInput = document.getElementById('amount');
  var noteInput = document.getElementById('note');
  var btnExpense = document.getElementById('btn-expense');
  var btnIncome = document.getElementById('btn-income');
  var btnSave = document.getElementById('btn-save');

  // ===== Init =====
  function init() {
    var data = Storage.getAll();
    if (data === null) {
      // 数据损坏，重置
      showGlobalError('数据已损坏，已自动重置');
      records = [];
      Storage.saveAll([]);
      // 3 秒后自动隐藏
      setTimeout(hideGlobalError, 3000);
    } else {
      records = data;
    }

    btnExpense.addEventListener('click', function () { setType('expense'); });
    btnIncome.addEventListener('click', function () { setType('income'); });
    btnSave.addEventListener('click', handleSave);
    // 回车键保存
    amountInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { handleSave(); }
    });
    noteInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { handleSave(); }
    });

    render();
  }

  // ===== Type Toggle =====
  function setType(type) {
    currentType = type;
    if (type === 'expense') {
      btnExpense.classList.add('active');
      btnIncome.classList.remove('active');
    } else {
      btnIncome.classList.add('active');
      btnExpense.classList.remove('active');
    }
  }

  // ===== Save Handler =====
  function handleSave() {
    var amountStr = amountInput.value.trim();

    // 校验金额
    if (!amountStr) {
      showFormError('请输入金额');
      return;
    }
    var amount = parseFloat(amountStr);
    if (isNaN(amount) || amount <= 0) {
      showFormError('请输入有效金额');
      return;
    }

    // 四舍五入到两位小数
    var rounded = Math.round(amount * 100) / 100;

    // 备注默认值
    var note = noteInput.value.trim();
    if (!note) {
      note = '--';
    }

    // 构建记录
    var now = new Date();
    var record = {
      id: now.getTime().toString(),
      type: currentType,
      amount: rounded,
      note: note,
      date: now.getFullYear() + '-' +
            String(now.getMonth() + 1).padStart(2, '0') + '-' +
            String(now.getDate()).padStart(2, '0')
    };

    // 保存
    var result = Storage.addRecord(record);
    if (!result.success) {
      if (result.error === 'data-corrupt') {
        showGlobalError('数据已损坏，已自动重置');
        Storage.saveAll([]);
      } else if (result.error === 'storage-full') {
        showGlobalError('存储空间不足，请清理浏览器数据');
      }
      return;
    }

    // 重新加载
    records = Storage.getAll() || [];
    clearForm();
    hideFormError();
    render();
  }

  // ===== Delete Handler =====
  function handleDelete(id) {
    if (!confirm('确认删除这条记录？')) {
      return;
    }

    var result = Storage.deleteRecord(id);
    if (!result.success) {
      showGlobalError('删除失败');
      return;
    }

    records = Storage.getAll() || [];
    render();
  }

  // ===== Render =====
  function render() {
    renderSummary();
    renderList();
  }

  function renderSummary() {
    // 本月筛选
    var now = new Date();
    var thisMonth = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');

    var totalIncome = 0;
    var totalExpense = 0;

    records.forEach(function (r) {
      if (r.date.indexOf(thisMonth) === 0) {
        if (r.type === 'income') {
          totalIncome += r.amount;
        } else {
          totalExpense += r.amount;
        }
      }
    });

    totalIncomeEl.textContent = '¥' + totalIncome.toFixed(2);
    totalExpenseEl.textContent = '¥' + totalExpense.toFixed(2);

    var balance = totalIncome - totalExpense;
    balanceEl.textContent = (balance >= 0 ? '¥' : '-¥') + Math.abs(balance).toFixed(2);
    balanceEl.className = balance >= 0 ? 'positive' : 'negative';
  }

  function renderList() {
    if (records.length === 0) {
      recordsListEl.innerHTML = '';
      emptyHintEl.classList.remove('hidden');
      return;
    }

    emptyHintEl.classList.add('hidden');

    // 按 id（时间戳）倒序排列
    var sorted = records.slice().sort(function (a, b) {
      return parseInt(b.id) - parseInt(a.id);
    });

    var html = '';
    sorted.forEach(function (r) {
      var sign = r.type === 'income' ? '+' : '-';
      var cssClass = r.type === 'income' ? 'income' : 'expense';
      // 显示时截取月/日
      var dateParts = r.date.split('-');
      var shortDate = parseInt(dateParts[1]) + '/' + parseInt(dateParts[2]);

      html += '<div class="record-item">' +
        '<span class="record-date">' + shortDate + '</span>' +
        '<span class="record-note">' + escapeHtml(r.note) + '</span>' +
        '<span class="record-amount ' + cssClass + '">' + sign + '¥' + r.amount.toFixed(2) + '</span>' +
        '<button class="btn-delete" data-id="' + r.id + '">删除</button>' +
      '</div>';
    });

    recordsListEl.innerHTML = html;

    // 绑定删除事件
    var deleteButtons = recordsListEl.querySelectorAll('.btn-delete');
    deleteButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        handleDelete(btn.getAttribute('data-id'));
      });
    });
  }

  // ===== Helpers =====
  function clearForm() {
    amountInput.value = '';
    noteInput.value = '';
    amountInput.focus();
  }

  function showFormError(msg) {
    formErrorEl.textContent = msg;
    formErrorEl.classList.remove('hidden');
  }

  function hideFormError() {
    formErrorEl.classList.add('hidden');
  }

  function showGlobalError(msg) {
    globalErrorEl.textContent = msg;
    globalErrorEl.classList.remove('hidden');
    // 3 秒后自动隐藏
    clearTimeout(globalErrorEl._timeout);
    globalErrorEl._timeout = setTimeout(hideGlobalError, 3000);
  }

  function hideGlobalError() {
    globalErrorEl.classList.add('hidden');
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  // ===== 启动 =====
  init();

})();
