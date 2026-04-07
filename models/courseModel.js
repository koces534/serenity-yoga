// models/courseModel.js
import { coursesDb } from './_db.js';

export const CourseModel = {
  async create(course) { return coursesDb.insert(course); },
  async findById(id) { return coursesDb.findOne({ _id: id }); },
  async list(filter = {}) { return coursesDb.find(filter).sort({ startDate: 1 }); },
  async update(id, patch) {
    await coursesDb.update({ _id: id }, { $set: patch });
    return this.findById(id);
  },
  async delete(id) { return coursesDb.remove({ _id: id }, {}); },
};

