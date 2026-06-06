var STORAGE_KEY = 'jizhang_records';

var Storage = {
  /**
   * 获取全部记录
   * @returns {Array|null} 记录数组，数据损坏时返回 null
   */
  getAll: function () {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      var data = JSON.parse(raw);
      if (!Array.isArray(data)) {
        return null;
      }
      return data;
    } catch (e) {
      console.error('Storage read error:', e);
      return null;
    }
  },

  /**
   * 保存全部记录
   * @param {Array} records
   * @returns {boolean} 是否保存成功
   */
  saveAll: function (records) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      return true;
    } catch (e) {
      console.error('Storage write error:', e);
      return false;
    }
  },

  /**
   * 添加一条记录
   * @param {Object} record
   * @returns {{ success: boolean, error: string|null }}
   */
  addRecord: function (record) {
    var records = this.getAll();
    if (records === null) {
      return { success: false, error: 'data-corrupt' };
    }
    records.push(record);
    var saved = this.saveAll(records);
    if (!saved) {
      return { success: false, error: 'storage-full' };
    }
    return { success: true, error: null };
  },

  /**
   * 删除一条记录
   * @param {string} id
   * @returns {{ success: boolean, error: string|null }}
   */
  deleteRecord: function (id) {
    var records = this.getAll();
    if (records === null) {
      return { success: false, error: 'data-corrupt' };
    }
    var filtered = records.filter(function (r) {
      return r.id !== id;
    });
    var saved = this.saveAll(filtered);
    if (!saved) {
      return { success: false, error: 'storage-full' };
    }
    return { success: true, error: null };
  }
};
