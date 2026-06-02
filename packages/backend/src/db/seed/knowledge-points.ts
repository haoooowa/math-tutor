import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from '../schema/index.js';
import { sql } from 'drizzle-orm';

interface KpInput {
  code: string;
  nameZh: string;
  gradeLevel: string;
  semester: '上' | '下';
  category: 'number_and_algebra' | 'geometry' | 'statistics_probability' | 'comprehensive_practice';
  sortOrder: number;
  children?: KpInput[];
}

/**
 * Chinese Math Curriculum Knowledge Points (义务教育数学课程标准 + 普通高中数学课程标准)
 * Coding: G{grade}.{category}.{sequence}
 */
const curriculum: KpInput[] = [
  // ═══════════════════════════════════════════
  // Grade 1 (一年级)
  // ═══════════════════════════════════════════
  {
    code: 'G1.NUM.01', nameZh: '认识数字1-20', gradeLevel: '1', semester: '上',
    category: 'number_and_algebra', sortOrder: 1,
  },
  {
    code: 'G1.NUM.02', nameZh: '20以内加减法', gradeLevel: '1', semester: '上',
    category: 'number_and_algebra', sortOrder: 2,
  },
  {
    code: 'G1.NUM.03', nameZh: '认识钟表', gradeLevel: '1', semester: '上',
    category: 'number_and_algebra', sortOrder: 3,
  },
  {
    code: 'G1.GEO.01', nameZh: '认识平面图形', gradeLevel: '1', semester: '上',
    category: 'geometry', sortOrder: 4,
  },
  {
    code: 'G1.NUM.04', nameZh: '100以内数的认识', gradeLevel: '1', semester: '下',
    category: 'number_and_algebra', sortOrder: 5,
  },
  {
    code: 'G1.NUM.05', nameZh: '100以内加减法', gradeLevel: '1', semester: '下',
    category: 'number_and_algebra', sortOrder: 6,
  },
  {
    code: 'G1.NUM.06', nameZh: '认识人民币', gradeLevel: '1', semester: '下',
    category: 'number_and_algebra', sortOrder: 7,
  },
  {
    code: 'G1.GEO.02', nameZh: '认识立体图形', gradeLevel: '1', semester: '下',
    category: 'geometry', sortOrder: 8,
  },

  // ═══════════════════════════════════════════
  // Grade 2 (二年级)
  // ═══════════════════════════════════════════
  {
    code: 'G2.NUM.01', nameZh: '表内乘法（一）', gradeLevel: '2', semester: '上',
    category: 'number_and_algebra', sortOrder: 1,
  },
  {
    code: 'G2.NUM.02', nameZh: '100以内加减法（二）', gradeLevel: '2', semester: '上',
    category: 'number_and_algebra', sortOrder: 2,
  },
  {
    code: 'G2.NUM.03', nameZh: '长度单位', gradeLevel: '2', semester: '上',
    category: 'number_and_algebra', sortOrder: 3,
  },
  {
    code: 'G2.GEO.01', nameZh: '角的初步认识', gradeLevel: '2', semester: '上',
    category: 'geometry', sortOrder: 4,
  },
  {
    code: 'G2.NUM.04', nameZh: '表内乘法（二）', gradeLevel: '2', semester: '下',
    category: 'number_and_algebra', sortOrder: 5,
  },
  {
    code: 'G2.NUM.05', nameZh: '表内除法', gradeLevel: '2', semester: '下',
    category: 'number_and_algebra', sortOrder: 6,
  },
  {
    code: 'G2.NUM.06', nameZh: '万以内数的认识', gradeLevel: '2', semester: '下',
    category: 'number_and_algebra', sortOrder: 7,
  },
  {
    code: 'G2.NUM.07', nameZh: '克与千克', gradeLevel: '2', semester: '下',
    category: 'number_and_algebra', sortOrder: 8,
  },

  // ═══════════════════════════════════════════
  // Grade 3 (三年级)
  // ═══════════════════════════════════════════
  {
    code: 'G3.NUM.01', nameZh: '万以内加减法', gradeLevel: '3', semester: '上',
    category: 'number_and_algebra', sortOrder: 1,
  },
  {
    code: 'G3.NUM.02', nameZh: '多位数乘一位数', gradeLevel: '3', semester: '上',
    category: 'number_and_algebra', sortOrder: 2,
  },
  {
    code: 'G3.NUM.03', nameZh: '分数的初步认识', gradeLevel: '3', semester: '上',
    category: 'number_and_algebra', sortOrder: 3,
  },
  {
    code: 'G3.GEO.01', nameZh: '长方形和正方形', gradeLevel: '3', semester: '上',
    category: 'geometry', sortOrder: 4,
  },
  {
    code: 'G3.NUM.04', nameZh: '两位数乘两位数', gradeLevel: '3', semester: '下',
    category: 'number_and_algebra', sortOrder: 5,
  },
  {
    code: 'G3.NUM.05', nameZh: '小数的初步认识', gradeLevel: '3', semester: '下',
    category: 'number_and_algebra', sortOrder: 6,
  },
  {
    code: 'G3.NUM.06', nameZh: '年月日', gradeLevel: '3', semester: '下',
    category: 'number_and_algebra', sortOrder: 7,
  },
  {
    code: 'G3.GEO.02', nameZh: '面积', gradeLevel: '3', semester: '下',
    category: 'geometry', sortOrder: 8,
  },

  // ═══════════════════════════════════════════
  // Grade 4 (四年级)
  // ═══════════════════════════════════════════
  {
    code: 'G4.NUM.01', nameZh: '大数的认识', gradeLevel: '4', semester: '上',
    category: 'number_and_algebra', sortOrder: 1,
  },
  {
    code: 'G4.NUM.02', nameZh: '公顷与平方千米', gradeLevel: '4', semester: '上',
    category: 'number_and_algebra', sortOrder: 2,
  },
  {
    code: 'G4.GEO.01', nameZh: '角的度量', gradeLevel: '4', semester: '上',
    category: 'geometry', sortOrder: 3,
  },
  {
    code: 'G4.NUM.03', nameZh: '三位数乘两位数', gradeLevel: '4', semester: '上',
    category: 'number_and_algebra', sortOrder: 4,
  },
  {
    code: 'G4.GEO.02', nameZh: '平行四边形与梯形', gradeLevel: '4', semester: '上',
    category: 'geometry', sortOrder: 5,
  },
  {
    code: 'G4.NUM.04', nameZh: '除数是两位数的除法', gradeLevel: '4', semester: '上',
    category: 'number_and_algebra', sortOrder: 6,
  },
  {
    code: 'G4.STA.01', nameZh: '条形统计图', gradeLevel: '4', semester: '上',
    category: 'statistics_probability', sortOrder: 7,
  },
  {
    code: 'G4.NUM.05', nameZh: '四则运算', gradeLevel: '4', semester: '下',
    category: 'number_and_algebra', sortOrder: 8,
  },
  {
    code: 'G4.NUM.06', nameZh: '运算定律', gradeLevel: '4', semester: '下',
    category: 'number_and_algebra', sortOrder: 9,
  },
  {
    code: 'G4.NUM.07', nameZh: '小数的意义与性质', gradeLevel: '4', semester: '下',
    category: 'number_and_algebra', sortOrder: 10,
  },
  {
    code: 'G4.NUM.08', nameZh: '小数的加减法', gradeLevel: '4', semester: '下',
    category: 'number_and_algebra', sortOrder: 11,
  },
  {
    code: 'G4.GEO.03', nameZh: '三角形', gradeLevel: '4', semester: '下',
    category: 'geometry', sortOrder: 12,
  },
  {
    code: 'G4.GEO.04', nameZh: '图形的运动（轴对称与平移）', gradeLevel: '4', semester: '下',
    category: 'geometry', sortOrder: 13,
  },

  // ═══════════════════════════════════════════
  // Grade 5 (五年级)
  // ═══════════════════════════════════════════
  {
    code: 'G5.NUM.01', nameZh: '小数乘法', gradeLevel: '5', semester: '上',
    category: 'number_and_algebra', sortOrder: 1,
  },
  {
    code: 'G5.NUM.02', nameZh: '小数除法', gradeLevel: '5', semester: '上',
    category: 'number_and_algebra', sortOrder: 2,
  },
  {
    code: 'G5.GEO.01', nameZh: '位置（数对）', gradeLevel: '5', semester: '上',
    category: 'geometry', sortOrder: 3,
  },
  {
    code: 'G5.NUM.03', nameZh: '简易方程', gradeLevel: '5', semester: '上',
    category: 'number_and_algebra', sortOrder: 4,
  },
  {
    code: 'G5.GEO.02', nameZh: '多边形的面积', gradeLevel: '5', semester: '上',
    category: 'geometry', sortOrder: 5,
  },
  {
    code: 'G5.STA.01', nameZh: '可能性', gradeLevel: '5', semester: '上',
    category: 'statistics_probability', sortOrder: 6,
  },
  {
    code: 'G5.NUM.04', nameZh: '因数和倍数', gradeLevel: '5', semester: '下',
    category: 'number_and_algebra', sortOrder: 7,
  },
  {
    code: 'G5.NUM.05', nameZh: '分数的意义与性质', gradeLevel: '5', semester: '下',
    category: 'number_and_algebra', sortOrder: 8,
  },
  {
    code: 'G5.NUM.06', nameZh: '分数的加减法', gradeLevel: '5', semester: '下',
    category: 'number_and_algebra', sortOrder: 9,
  },
  {
    code: 'G5.GEO.03', nameZh: '长方体和正方体', gradeLevel: '5', semester: '下',
    category: 'geometry', sortOrder: 10,
  },
  {
    code: 'G5.STA.02', nameZh: '折线统计图', gradeLevel: '5', semester: '下',
    category: 'statistics_probability', sortOrder: 11,
  },

  // ═══════════════════════════════════════════
  // Grade 6 (六年级)
  // ═══════════════════════════════════════════
  {
    code: 'G6.NUM.01', nameZh: '分数乘法', gradeLevel: '6', semester: '上',
    category: 'number_and_algebra', sortOrder: 1,
  },
  {
    code: 'G6.NUM.02', nameZh: '分数除法', gradeLevel: '6', semester: '上',
    category: 'number_and_algebra', sortOrder: 2,
  },
  {
    code: 'G6.NUM.03', nameZh: '比', gradeLevel: '6', semester: '上',
    category: 'number_and_algebra', sortOrder: 3,
  },
  {
    code: 'G6.GEO.01', nameZh: '圆', gradeLevel: '6', semester: '上',
    category: 'geometry', sortOrder: 4,
  },
  {
    code: 'G6.NUM.04', nameZh: '百分数（一）', gradeLevel: '6', semester: '上',
    category: 'number_and_algebra', sortOrder: 5,
  },
  {
    code: 'G6.GEO.02', nameZh: '扇形统计图', gradeLevel: '6', semester: '上',
    category: 'statistics_probability', sortOrder: 6,
  },
  {
    code: 'G6.NUM.05', nameZh: '负数', gradeLevel: '6', semester: '下',
    category: 'number_and_algebra', sortOrder: 7,
  },
  {
    code: 'G6.NUM.06', nameZh: '百分数（二）', gradeLevel: '6', semester: '下',
    category: 'number_and_algebra', sortOrder: 8,
  },
  {
    code: 'G6.GEO.03', nameZh: '圆柱与圆锥', gradeLevel: '6', semester: '下',
    category: 'geometry', sortOrder: 9,
  },
  {
    code: 'G6.NUM.07', nameZh: '比例', gradeLevel: '6', semester: '下',
    category: 'number_and_algebra', sortOrder: 10,
  },
  {
    code: 'G6.GEO.04', nameZh: '鸽巢原理', gradeLevel: '6', semester: '下',
    category: 'comprehensive_practice', sortOrder: 11,
  },

  // ═══════════════════════════════════════════
  // Grade 7 (初一 / 七年级)
  // ═══════════════════════════════════════════
  {
    code: 'G7.ALG.01', nameZh: '有理数', gradeLevel: '7', semester: '上',
    category: 'number_and_algebra', sortOrder: 1, children: [
      { code: 'G7.ALG.01.01', nameZh: '正数与负数', gradeLevel: '7', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G7.ALG.01.02', nameZh: '有理数的加减法', gradeLevel: '7', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G7.ALG.01.03', nameZh: '有理数的乘除法', gradeLevel: '7', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G7.ALG.01.04', nameZh: '有理数的乘方', gradeLevel: '7', semester: '上', category: 'number_and_algebra', sortOrder: 4 },
    ],
  },
  {
    code: 'G7.ALG.02', nameZh: '整式的加减', gradeLevel: '7', semester: '上',
    category: 'number_and_algebra', sortOrder: 2, children: [
      { code: 'G7.ALG.02.01', nameZh: '单项式与多项式', gradeLevel: '7', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G7.ALG.02.02', nameZh: '合并同类项', gradeLevel: '7', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G7.ALG.02.03', nameZh: '去括号法则', gradeLevel: '7', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
    ],
  },
  {
    code: 'G7.ALG.03', nameZh: '一元一次方程', gradeLevel: '7', semester: '上',
    category: 'number_and_algebra', sortOrder: 3, children: [
      { code: 'G7.ALG.03.01', nameZh: '方程的概念', gradeLevel: '7', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G7.ALG.03.02', nameZh: '解一元一次方程', gradeLevel: '7', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G7.ALG.03.03', nameZh: '实际问题与一元一次方程', gradeLevel: '7', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
    ],
  },
  {
    code: 'G7.GEO.01', nameZh: '几何图形初步', gradeLevel: '7', semester: '上',
    category: 'geometry', sortOrder: 4, children: [
      { code: 'G7.GEO.01.01', nameZh: '立体图形与平面图形', gradeLevel: '7', semester: '上', category: 'geometry', sortOrder: 1 },
      { code: 'G7.GEO.01.02', nameZh: '线段、射线、直线', gradeLevel: '7', semester: '上', category: 'geometry', sortOrder: 2 },
      { code: 'G7.GEO.01.03', nameZh: '角的概念与度量', gradeLevel: '7', semester: '上', category: 'geometry', sortOrder: 3 },
    ],
  },
  {
    code: 'G7.GEO.02', nameZh: '相交线与平行线', gradeLevel: '7', semester: '下',
    category: 'geometry', sortOrder: 5, children: [
      { code: 'G7.GEO.02.01', nameZh: '对顶角与邻补角', gradeLevel: '7', semester: '下', category: 'geometry', sortOrder: 1 },
      { code: 'G7.GEO.02.02', nameZh: '垂线及其性质', gradeLevel: '7', semester: '下', category: 'geometry', sortOrder: 2 },
      { code: 'G7.GEO.02.03', nameZh: '平行线的判定', gradeLevel: '7', semester: '下', category: 'geometry', sortOrder: 3 },
      { code: 'G7.GEO.02.04', nameZh: '平行线的性质', gradeLevel: '7', semester: '下', category: 'geometry', sortOrder: 4 },
    ],
  },
  {
    code: 'G7.NUM.01', nameZh: '实数', gradeLevel: '7', semester: '下',
    category: 'number_and_algebra', sortOrder: 6, children: [
      { code: 'G7.NUM.01.01', nameZh: '平方根', gradeLevel: '7', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G7.NUM.01.02', nameZh: '立方根', gradeLevel: '7', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G7.NUM.01.03', nameZh: '无理数与实数', gradeLevel: '7', semester: '下', category: 'number_and_algebra', sortOrder: 3 },
    ],
  },
  {
    code: 'G7.GEO.03', nameZh: '平面直角坐标系', gradeLevel: '7', semester: '下',
    category: 'geometry', sortOrder: 7, children: [
      { code: 'G7.GEO.03.01', nameZh: '有序数对', gradeLevel: '7', semester: '下', category: 'geometry', sortOrder: 1 },
      { code: 'G7.GEO.03.02', nameZh: '坐标方法的简单应用', gradeLevel: '7', semester: '下', category: 'geometry', sortOrder: 2 },
    ],
  },
  {
    code: 'G7.ALG.04', nameZh: '二元一次方程组', gradeLevel: '7', semester: '下',
    category: 'number_and_algebra', sortOrder: 8, children: [
      { code: 'G7.ALG.04.01', nameZh: '二元一次方程的概念', gradeLevel: '7', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G7.ALG.04.02', nameZh: '消元法——代入法', gradeLevel: '7', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G7.ALG.04.03', nameZh: '消元法——加减法', gradeLevel: '7', semester: '下', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G7.ALG.04.04', nameZh: '三元一次方程组解法', gradeLevel: '7', semester: '下', category: 'number_and_algebra', sortOrder: 4 },
    ],
  },
  {
    code: 'G7.ALG.05', nameZh: '不等式与不等式组', gradeLevel: '7', semester: '下',
    category: 'number_and_algebra', sortOrder: 9, children: [
      { code: 'G7.ALG.05.01', nameZh: '不等式的性质', gradeLevel: '7', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G7.ALG.05.02', nameZh: '一元一次不等式', gradeLevel: '7', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G7.ALG.05.03', nameZh: '一元一次不等式组', gradeLevel: '7', semester: '下', category: 'number_and_algebra', sortOrder: 3 },
    ],
  },
  {
    code: 'G7.STA.01', nameZh: '数据的收集与整理', gradeLevel: '7', semester: '下',
    category: 'statistics_probability', sortOrder: 10,
  },

  // ═══════════════════════════════════════════
  // Grade 8 (初二 / 八年级)
  // ═══════════════════════════════════════════
  {
    code: 'G8.GEO.01', nameZh: '三角形', gradeLevel: '8', semester: '上',
    category: 'geometry', sortOrder: 1, children: [
      { code: 'G8.GEO.01.01', nameZh: '与三角形有关的线段', gradeLevel: '8', semester: '上', category: 'geometry', sortOrder: 1 },
      { code: 'G8.GEO.01.02', nameZh: '三角形的内角与外角', gradeLevel: '8', semester: '上', category: 'geometry', sortOrder: 2 },
    ],
  },
  {
    code: 'G8.GEO.02', nameZh: '全等三角形', gradeLevel: '8', semester: '上',
    category: 'geometry', sortOrder: 2, children: [
      { code: 'G8.GEO.02.01', nameZh: '全等三角形的概念', gradeLevel: '8', semester: '上', category: 'geometry', sortOrder: 1 },
      { code: 'G8.GEO.02.02', nameZh: 'SSS判定', gradeLevel: '8', semester: '上', category: 'geometry', sortOrder: 2 },
      { code: 'G8.GEO.02.03', nameZh: 'SAS判定', gradeLevel: '8', semester: '上', category: 'geometry', sortOrder: 3 },
      { code: 'G8.GEO.02.04', nameZh: 'ASA与AAS判定', gradeLevel: '8', semester: '上', category: 'geometry', sortOrder: 4 },
      { code: 'G8.GEO.02.05', nameZh: 'HL判定（直角三角形）', gradeLevel: '8', semester: '上', category: 'geometry', sortOrder: 5 },
    ],
  },
  {
    code: 'G8.GEO.03', nameZh: '轴对称', gradeLevel: '8', semester: '上',
    category: 'geometry', sortOrder: 3, children: [
      { code: 'G8.GEO.03.01', nameZh: '轴对称与轴对称图形', gradeLevel: '8', semester: '上', category: 'geometry', sortOrder: 1 },
      { code: 'G8.GEO.03.02', nameZh: '等腰三角形', gradeLevel: '8', semester: '上', category: 'geometry', sortOrder: 2 },
      { code: 'G8.GEO.03.03', nameZh: '等边三角形', gradeLevel: '8', semester: '上', category: 'geometry', sortOrder: 3 },
    ],
  },
  {
    code: 'G8.ALG.01', nameZh: '整式的乘法与因式分解', gradeLevel: '8', semester: '上',
    category: 'number_and_algebra', sortOrder: 4, children: [
      { code: 'G8.ALG.01.01', nameZh: '幂的运算', gradeLevel: '8', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G8.ALG.01.02', nameZh: '整式的乘法', gradeLevel: '8', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G8.ALG.01.03', nameZh: '乘法公式（平方差与完全平方）', gradeLevel: '8', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G8.ALG.01.04', nameZh: '提公因式法', gradeLevel: '8', semester: '上', category: 'number_and_algebra', sortOrder: 4 },
      { code: 'G8.ALG.01.05', nameZh: '公式法因式分解', gradeLevel: '8', semester: '上', category: 'number_and_algebra', sortOrder: 5 },
      { code: 'G8.ALG.01.06', nameZh: '十字相乘法', gradeLevel: '8', semester: '上', category: 'number_and_algebra', sortOrder: 6 },
    ],
  },
  {
    code: 'G8.ALG.02', nameZh: '分式', gradeLevel: '8', semester: '上',
    category: 'number_and_algebra', sortOrder: 5, children: [
      { code: 'G8.ALG.02.01', nameZh: '分式的概念与基本性质', gradeLevel: '8', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G8.ALG.02.02', nameZh: '分式的运算', gradeLevel: '8', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G8.ALG.02.03', nameZh: '分式方程', gradeLevel: '8', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
    ],
  },
  {
    code: 'G8.ALG.03', nameZh: '二次根式', gradeLevel: '8', semester: '下',
    category: 'number_and_algebra', sortOrder: 6, children: [
      { code: 'G8.ALG.03.01', nameZh: '二次根式的概念', gradeLevel: '8', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G8.ALG.03.02', nameZh: '二次根式的运算', gradeLevel: '8', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
    ],
  },
  {
    code: 'G8.GEO.04', nameZh: '勾股定理', gradeLevel: '8', semester: '下',
    category: 'geometry', sortOrder: 7, children: [
      { code: 'G8.GEO.04.01', nameZh: '勾股定理及其证明', gradeLevel: '8', semester: '下', category: 'geometry', sortOrder: 1 },
      { code: 'G8.GEO.04.02', nameZh: '勾股定理的逆定理', gradeLevel: '8', semester: '下', category: 'geometry', sortOrder: 2 },
      { code: 'G8.GEO.04.03', nameZh: '勾股定理的应用', gradeLevel: '8', semester: '下', category: 'geometry', sortOrder: 3 },
    ],
  },
  {
    code: 'G8.GEO.05', nameZh: '平行四边形', gradeLevel: '8', semester: '下',
    category: 'geometry', sortOrder: 8, children: [
      { code: 'G8.GEO.05.01', nameZh: '平行四边形的性质与判定', gradeLevel: '8', semester: '下', category: 'geometry', sortOrder: 1 },
      { code: 'G8.GEO.05.02', nameZh: '矩形的性质与判定', gradeLevel: '8', semester: '下', category: 'geometry', sortOrder: 2 },
      { code: 'G8.GEO.05.03', nameZh: '菱形的性质与判定', gradeLevel: '8', semester: '下', category: 'geometry', sortOrder: 3 },
      { code: 'G8.GEO.05.04', nameZh: '正方形的性质与判定', gradeLevel: '8', semester: '下', category: 'geometry', sortOrder: 4 },
      { code: 'G8.GEO.05.05', nameZh: '三角形的中位线定理', gradeLevel: '8', semester: '下', category: 'geometry', sortOrder: 5 },
    ],
  },
  {
    code: 'G8.ALG.04', nameZh: '一次函数', gradeLevel: '8', semester: '下',
    category: 'number_and_algebra', sortOrder: 9, children: [
      { code: 'G8.ALG.04.01', nameZh: '变量与函数', gradeLevel: '8', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G8.ALG.04.02', nameZh: '正比例函数', gradeLevel: '8', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G8.ALG.04.03', nameZh: '一次函数的图象与性质', gradeLevel: '8', semester: '下', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G8.ALG.04.04', nameZh: '一次函数与方程、不等式', gradeLevel: '8', semester: '下', category: 'number_and_algebra', sortOrder: 4 },
    ],
  },
  {
    code: 'G8.STA.01', nameZh: '数据的分析', gradeLevel: '8', semester: '下',
    category: 'statistics_probability', sortOrder: 10, children: [
      { code: 'G8.STA.01.01', nameZh: '平均数', gradeLevel: '8', semester: '下', category: 'statistics_probability', sortOrder: 1 },
      { code: 'G8.STA.01.02', nameZh: '中位数与众数', gradeLevel: '8', semester: '下', category: 'statistics_probability', sortOrder: 2 },
      { code: 'G8.STA.01.03', nameZh: '方差与标准差', gradeLevel: '8', semester: '下', category: 'statistics_probability', sortOrder: 3 },
    ],
  },

  // ═══════════════════════════════════════════
  // Grade 9 (初三 / 九年级)
  // ═══════════════════════════════════════════
  {
    code: 'G9.ALG.01', nameZh: '一元二次方程', gradeLevel: '9', semester: '上',
    category: 'number_and_algebra', sortOrder: 1, children: [
      { code: 'G9.ALG.01.01', nameZh: '一元二次方程的概念', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G9.ALG.01.02', nameZh: '直接开平方法与配方法', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G9.ALG.01.03', nameZh: '公式法', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G9.ALG.01.04', nameZh: '因式分解法', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 4 },
      { code: 'G9.ALG.01.05', nameZh: '根与系数的关系（韦达定理）', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 5 },
      { code: 'G9.ALG.01.06', nameZh: '实际问题与一元二次方程', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 6 },
    ],
  },
  {
    code: 'G9.ALG.02', nameZh: '二次函数', gradeLevel: '9', semester: '上',
    category: 'number_and_algebra', sortOrder: 2, children: [
      { code: 'G9.ALG.02.01', nameZh: '二次函数的概念', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G9.ALG.02.02', nameZh: '二次函数的图象与性质', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G9.ALG.02.03', nameZh: '二次函数的顶点式与交点式', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G9.ALG.02.04', nameZh: '二次函数与一元二次方程', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 4 },
      { code: 'G9.ALG.02.05', nameZh: '二次函数的应用', gradeLevel: '9', semester: '上', category: 'number_and_algebra', sortOrder: 5 },
    ],
  },
  {
    code: 'G9.GEO.01', nameZh: '旋转', gradeLevel: '9', semester: '上',
    category: 'geometry', sortOrder: 3, children: [
      { code: 'G9.GEO.01.01', nameZh: '旋转的概念与性质', gradeLevel: '9', semester: '上', category: 'geometry', sortOrder: 1 },
      { code: 'G9.GEO.01.02', nameZh: '中心对称', gradeLevel: '9', semester: '上', category: 'geometry', sortOrder: 2 },
    ],
  },
  {
    code: 'G9.GEO.02', nameZh: '圆', gradeLevel: '9', semester: '上',
    category: 'geometry', sortOrder: 4, children: [
      { code: 'G9.GEO.02.01', nameZh: '圆的概念与性质', gradeLevel: '9', semester: '上', category: 'geometry', sortOrder: 1 },
      { code: 'G9.GEO.02.02', nameZh: '垂径定理', gradeLevel: '9', semester: '上', category: 'geometry', sortOrder: 2 },
      { code: 'G9.GEO.02.03', nameZh: '圆周角定理', gradeLevel: '9', semester: '上', category: 'geometry', sortOrder: 3 },
      { code: 'G9.GEO.02.04', nameZh: '点与圆的位置关系', gradeLevel: '9', semester: '上', category: 'geometry', sortOrder: 4 },
      { code: 'G9.GEO.02.05', nameZh: '直线与圆的位置关系（切线）', gradeLevel: '9', semester: '上', category: 'geometry', sortOrder: 5 },
    ],
  },
  {
    code: 'G9.STA.01', nameZh: '概率初步', gradeLevel: '9', semester: '上',
    category: 'statistics_probability', sortOrder: 5,
  },
  {
    code: 'G9.ALG.03', nameZh: '反比例函数', gradeLevel: '9', semester: '下',
    category: 'number_and_algebra', sortOrder: 6, children: [
      { code: 'G9.ALG.03.01', nameZh: '反比例函数的概念', gradeLevel: '9', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G9.ALG.03.02', nameZh: '反比例函数的图象与性质', gradeLevel: '9', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G9.ALG.03.03', nameZh: '反比例函数的应用', gradeLevel: '9', semester: '下', category: 'number_and_algebra', sortOrder: 3 },
    ],
  },
  {
    code: 'G9.GEO.03', nameZh: '相似', gradeLevel: '9', semester: '下',
    category: 'geometry', sortOrder: 7, children: [
      { code: 'G9.GEO.03.01', nameZh: '比例线段', gradeLevel: '9', semester: '下', category: 'geometry', sortOrder: 1 },
      { code: 'G9.GEO.03.02', nameZh: '相似三角形的判定', gradeLevel: '9', semester: '下', category: 'geometry', sortOrder: 2 },
      { code: 'G9.GEO.03.03', nameZh: '相似三角形的性质', gradeLevel: '9', semester: '下', category: 'geometry', sortOrder: 3 },
      { code: 'G9.GEO.03.04', nameZh: '相似三角形的应用', gradeLevel: '9', semester: '下', category: 'geometry', sortOrder: 4 },
    ],
  },
  {
    code: 'G9.TRI.01', nameZh: '锐角三角函数', gradeLevel: '9', semester: '下',
    category: 'geometry', sortOrder: 8, children: [
      { code: 'G9.TRI.01.01', nameZh: '正弦、余弦、正切', gradeLevel: '9', semester: '下', category: 'geometry', sortOrder: 1 },
      { code: 'G9.TRI.01.02', nameZh: '特殊角的三角函数值', gradeLevel: '9', semester: '下', category: 'geometry', sortOrder: 2 },
      { code: 'G9.TRI.01.03', nameZh: '解直角三角形', gradeLevel: '9', semester: '下', category: 'geometry', sortOrder: 3 },
      { code: 'G9.TRI.01.04', nameZh: '解直角三角形的应用', gradeLevel: '9', semester: '下', category: 'geometry', sortOrder: 4 },
    ],
  },
  {
    code: 'G9.GEO.04', nameZh: '投影与视图', gradeLevel: '9', semester: '下',
    category: 'geometry', sortOrder: 9,
  },

  // ═══════════════════════════════════════════
  // Grade 10 (高一 / 十年级)
  // ═══════════════════════════════════════════
  {
    code: 'G10.FUN.01', nameZh: '集合的概念与运算', gradeLevel: '10', semester: '上',
    category: 'number_and_algebra', sortOrder: 1, children: [
      { code: 'G10.FUN.01.01', nameZh: '集合的概念与表示', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G10.FUN.01.02', nameZh: '集合间的基本关系', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G10.FUN.01.03', nameZh: '集合的基本运算', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
    ],
  },
  {
    code: 'G10.FUN.02', nameZh: '常用逻辑用语', gradeLevel: '10', semester: '上',
    category: 'number_and_algebra', sortOrder: 2, children: [
      { code: 'G10.FUN.02.01', nameZh: '充分条件与必要条件', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G10.FUN.02.02', nameZh: '全称量词与存在量词', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
    ],
  },
  {
    code: 'G10.FUN.03', nameZh: '函数的概念与性质', gradeLevel: '10', semester: '上',
    category: 'number_and_algebra', sortOrder: 3, children: [
      { code: 'G10.FUN.03.01', nameZh: '函数的概念及其表示', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G10.FUN.03.02', nameZh: '函数的定义域与值域', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G10.FUN.03.03', nameZh: '函数的单调性', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G10.FUN.03.04', nameZh: '函数的奇偶性', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 4 },
    ],
  },
  {
    code: 'G10.FUN.04', nameZh: '指数函数与对数函数', gradeLevel: '10', semester: '上',
    category: 'number_and_algebra', sortOrder: 4, children: [
      { code: 'G10.FUN.04.01', nameZh: '指数与指数幂的运算', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G10.FUN.04.02', nameZh: '指数函数及其性质', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G10.FUN.04.03', nameZh: '对数与对数运算', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G10.FUN.04.04', nameZh: '对数函数及其性质', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 4 },
    ],
  },
  {
    code: 'G10.FUN.05', nameZh: '幂函数', gradeLevel: '10', semester: '上',
    category: 'number_and_algebra', sortOrder: 5,
  },
  {
    code: 'G10.FUN.06', nameZh: '函数的应用', gradeLevel: '10', semester: '上',
    category: 'number_and_algebra', sortOrder: 6, children: [
      { code: 'G10.FUN.06.01', nameZh: '函数与方程', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G10.FUN.06.02', nameZh: '函数模型及其应用', gradeLevel: '10', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
    ],
  },
  {
    code: 'G10.TRI.01', nameZh: '三角函数', gradeLevel: '10', semester: '下',
    category: 'number_and_algebra', sortOrder: 7, children: [
      { code: 'G10.TRI.01.01', nameZh: '任意角与弧度制', gradeLevel: '10', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G10.TRI.01.02', nameZh: '任意角的三角函数', gradeLevel: '10', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G10.TRI.01.03', nameZh: '三角函数的诱导公式', gradeLevel: '10', semester: '下', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G10.TRI.01.04', nameZh: '三角函数的图象与性质', gradeLevel: '10', semester: '下', category: 'number_and_algebra', sortOrder: 4 },
      { code: 'G10.TRI.01.05', nameZh: '函数y=Asin(ωx+φ)的图象', gradeLevel: '10', semester: '下', category: 'number_and_algebra', sortOrder: 5 },
      { code: 'G10.TRI.01.06', nameZh: '三角恒等变换', gradeLevel: '10', semester: '下', category: 'number_and_algebra', sortOrder: 6 },
    ],
  },
  {
    code: 'G10.VEC.01', nameZh: '平面向量', gradeLevel: '10', semester: '下',
    category: 'geometry', sortOrder: 8, children: [
      { code: 'G10.VEC.01.01', nameZh: '向量的概念', gradeLevel: '10', semester: '下', category: 'geometry', sortOrder: 1 },
      { code: 'G10.VEC.01.02', nameZh: '向量的线性运算', gradeLevel: '10', semester: '下', category: 'geometry', sortOrder: 2 },
      { code: 'G10.VEC.01.03', nameZh: '向量的坐标表示', gradeLevel: '10', semester: '下', category: 'geometry', sortOrder: 3 },
      { code: 'G10.VEC.01.04', nameZh: '向量的数量积', gradeLevel: '10', semester: '下', category: 'geometry', sortOrder: 4 },
      { code: 'G10.VEC.01.05', nameZh: '向量的应用', gradeLevel: '10', semester: '下', category: 'geometry', sortOrder: 5 },
    ],
  },
  {
    code: 'G10.NUM.01', nameZh: '复数', gradeLevel: '10', semester: '下',
    category: 'number_and_algebra', sortOrder: 9, children: [
      { code: 'G10.NUM.01.01', nameZh: '复数的概念', gradeLevel: '10', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G10.NUM.01.02', nameZh: '复数的四则运算', gradeLevel: '10', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
    ],
  },

  // ═══════════════════════════════════════════
  // Grade 11 (高二 / 十一年级)
  // ═══════════════════════════════════════════
  {
    code: 'G11.GEO.01', nameZh: '空间向量与立体几何', gradeLevel: '11', semester: '上',
    category: 'geometry', sortOrder: 1, children: [
      { code: 'G11.GEO.01.01', nameZh: '空间向量及其运算', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 1 },
      { code: 'G11.GEO.01.02', nameZh: '空间向量的坐标运算', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 2 },
      { code: 'G11.GEO.01.03', nameZh: '空间中点、线、面的位置关系', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 3 },
      { code: 'G11.GEO.01.04', nameZh: '直线与平面平行、垂直的判定与性质', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 4 },
      { code: 'G11.GEO.01.05', nameZh: '空间角的计算', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 5 },
    ],
  },
  {
    code: 'G11.GEO.02', nameZh: '直线与圆的方程', gradeLevel: '11', semester: '上',
    category: 'geometry', sortOrder: 2, children: [
      { code: 'G11.GEO.02.01', nameZh: '直线的倾斜角与斜率', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 1 },
      { code: 'G11.GEO.02.02', nameZh: '直线的方程', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 2 },
      { code: 'G11.GEO.02.03', nameZh: '两直线的位置关系', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 3 },
      { code: 'G11.GEO.02.04', nameZh: '圆的方程', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 4 },
      { code: 'G11.GEO.02.05', nameZh: '直线与圆的位置关系', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 5 },
      { code: 'G11.GEO.02.06', nameZh: '圆与圆的位置关系', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 6 },
    ],
  },
  {
    code: 'G11.GEO.03', nameZh: '圆锥曲线', gradeLevel: '11', semester: '上',
    category: 'geometry', sortOrder: 3, children: [
      { code: 'G11.GEO.03.01', nameZh: '椭圆', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 1 },
      { code: 'G11.GEO.03.02', nameZh: '双曲线', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 2 },
      { code: 'G11.GEO.03.03', nameZh: '抛物线', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 3 },
      { code: 'G11.GEO.03.04', nameZh: '直线与圆锥曲线的位置关系', gradeLevel: '11', semester: '上', category: 'geometry', sortOrder: 4 },
    ],
  },
  {
    code: 'G11.NUM.01', nameZh: '数列', gradeLevel: '11', semester: '下',
    category: 'number_and_algebra', sortOrder: 4, children: [
      { code: 'G11.NUM.01.01', nameZh: '数列的概念与表示', gradeLevel: '11', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G11.NUM.01.02', nameZh: '等差数列', gradeLevel: '11', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G11.NUM.01.03', nameZh: '等比数列', gradeLevel: '11', semester: '下', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G11.NUM.01.04', nameZh: '数列求和', gradeLevel: '11', semester: '下', category: 'number_and_algebra', sortOrder: 4 },
      { code: 'G11.NUM.01.05', nameZh: '数学归纳法', gradeLevel: '11', semester: '下', category: 'number_and_algebra', sortOrder: 5 },
    ],
  },
  {
    code: 'G11.CAL.01', nameZh: '导数及其应用', gradeLevel: '11', semester: '下',
    category: 'number_and_algebra', sortOrder: 5, children: [
      { code: 'G11.CAL.01.01', nameZh: '变化率与导数', gradeLevel: '11', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G11.CAL.01.02', nameZh: '导数的运算', gradeLevel: '11', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G11.CAL.01.03', nameZh: '导数与函数的单调性', gradeLevel: '11', semester: '下', category: 'number_and_algebra', sortOrder: 3 },
      { code: 'G11.CAL.01.04', nameZh: '导数与函数的极值、最值', gradeLevel: '11', semester: '下', category: 'number_and_algebra', sortOrder: 4 },
      { code: 'G11.CAL.01.05', nameZh: '导数的实际应用', gradeLevel: '11', semester: '下', category: 'number_and_algebra', sortOrder: 5 },
    ],
  },
  {
    code: 'G11.STA.01', nameZh: '计数原理', gradeLevel: '11', semester: '下',
    category: 'statistics_probability', sortOrder: 6, children: [
      { code: 'G11.STA.01.01', nameZh: '分类加法与分步乘法计数原理', gradeLevel: '11', semester: '下', category: 'statistics_probability', sortOrder: 1 },
      { code: 'G11.STA.01.02', nameZh: '排列', gradeLevel: '11', semester: '下', category: 'statistics_probability', sortOrder: 2 },
      { code: 'G11.STA.01.03', nameZh: '组合', gradeLevel: '11', semester: '下', category: 'statistics_probability', sortOrder: 3 },
      { code: 'G11.STA.01.04', nameZh: '二项式定理', gradeLevel: '11', semester: '下', category: 'statistics_probability', sortOrder: 4 },
    ],
  },
  {
    code: 'G11.STA.02', nameZh: '概率', gradeLevel: '11', semester: '下',
    category: 'statistics_probability', sortOrder: 7, children: [
      { code: 'G11.STA.02.01', nameZh: '随机事件的概率', gradeLevel: '11', semester: '下', category: 'statistics_probability', sortOrder: 1 },
      { code: 'G11.STA.02.02', nameZh: '古典概型', gradeLevel: '11', semester: '下', category: 'statistics_probability', sortOrder: 2 },
      { code: 'G11.STA.02.03', nameZh: '条件概率与独立事件', gradeLevel: '11', semester: '下', category: 'statistics_probability', sortOrder: 3 },
      { code: 'G11.STA.02.04', nameZh: '离散型随机变量及其分布列', gradeLevel: '11', semester: '下', category: 'statistics_probability', sortOrder: 4 },
      { code: 'G11.STA.02.05', nameZh: '二项分布', gradeLevel: '11', semester: '下', category: 'statistics_probability', sortOrder: 5 },
      { code: 'G11.STA.02.06', nameZh: '正态分布', gradeLevel: '11', semester: '下', category: 'statistics_probability', sortOrder: 6 },
    ],
  },

  // ═══════════════════════════════════════════
  // Grade 12 (高三 / 十二年级)
  // ═══════════════════════════════════════════
  {
    code: 'G12.STA.01', nameZh: '统计', gradeLevel: '12', semester: '上',
    category: 'statistics_probability', sortOrder: 1, children: [
      { code: 'G12.STA.01.01', nameZh: '随机抽样', gradeLevel: '12', semester: '上', category: 'statistics_probability', sortOrder: 1 },
      { code: 'G12.STA.01.02', nameZh: '用样本估计总体', gradeLevel: '12', semester: '上', category: 'statistics_probability', sortOrder: 2 },
      { code: 'G12.STA.01.03', nameZh: '变量间的相关关系', gradeLevel: '12', semester: '上', category: 'statistics_probability', sortOrder: 3 },
      { code: 'G12.STA.01.04', nameZh: '独立性检验', gradeLevel: '12', semester: '上', category: 'statistics_probability', sortOrder: 4 },
    ],
  },
  {
    code: 'G12.CAL.01', nameZh: '定积分', gradeLevel: '12', semester: '上',
    category: 'number_and_algebra', sortOrder: 2, children: [
      { code: 'G12.CAL.01.01', nameZh: '定积分的概念', gradeLevel: '12', semester: '上', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G12.CAL.01.02', nameZh: '微积分基本定理', gradeLevel: '12', semester: '上', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G12.CAL.01.03', nameZh: '定积分的应用', gradeLevel: '12', semester: '上', category: 'number_and_algebra', sortOrder: 3 },
    ],
  },
  {
    code: 'G12.NUM.01', nameZh: '推理与证明', gradeLevel: '12', semester: '上',
    category: 'comprehensive_practice', sortOrder: 3, children: [
      { code: 'G12.NUM.01.01', nameZh: '合情推理与演绎推理', gradeLevel: '12', semester: '上', category: 'comprehensive_practice', sortOrder: 1 },
      { code: 'G12.NUM.01.02', nameZh: '直接证明与间接证明', gradeLevel: '12', semester: '上', category: 'comprehensive_practice', sortOrder: 2 },
    ],
  },
  {
    code: 'G12.NUM.02', nameZh: '数系的扩充', gradeLevel: '12', semester: '上',
    category: 'number_and_algebra', sortOrder: 4,
  },
  {
    code: 'G12.GEO.01', nameZh: '坐标系与参数方程', gradeLevel: '12', semester: '下',
    category: 'geometry', sortOrder: 5, children: [
      { code: 'G12.GEO.01.01', nameZh: '极坐标系', gradeLevel: '12', semester: '下', category: 'geometry', sortOrder: 1 },
      { code: 'G12.GEO.01.02', nameZh: '参数方程', gradeLevel: '12', semester: '下', category: 'geometry', sortOrder: 2 },
    ],
  },
  {
    code: 'G12.ALG.01', nameZh: '不等式选讲', gradeLevel: '12', semester: '下',
    category: 'number_and_algebra', sortOrder: 6, children: [
      { code: 'G12.ALG.01.01', nameZh: '绝对值不等式', gradeLevel: '12', semester: '下', category: 'number_and_algebra', sortOrder: 1 },
      { code: 'G12.ALG.01.02', nameZh: '柯西不等式', gradeLevel: '12', semester: '下', category: 'number_and_algebra', sortOrder: 2 },
      { code: 'G12.ALG.01.03', nameZh: '排序不等式', gradeLevel: '12', semester: '下', category: 'number_and_algebra', sortOrder: 3 },
    ],
  },
  // 高考综合复习
  {
    code: 'G12.REV.01', nameZh: '高考数学总复习——函数与导数', gradeLevel: '12', semester: '下',
    category: 'number_and_algebra', sortOrder: 7,
  },
  {
    code: 'G12.REV.02', nameZh: '高考数学总复习——解析几何', gradeLevel: '12', semester: '下',
    category: 'geometry', sortOrder: 8,
  },
  {
    code: 'G12.REV.03', nameZh: '高考数学总复习——概率统计', gradeLevel: '12', semester: '下',
    category: 'statistics_probability', sortOrder: 9,
  },
];

export async function seedKnowledgePoints(
  db: PostgresJsDatabase<typeof schema>
) {
  console.log('📚 Seeding knowledge points...');

  // Check if already seeded
  const existing = await db.select({ count: sql<number>`count(*)` }).from(schema.knowledgePoints);
  if (existing[0] && Number(existing[0].count) > 0) {
    console.log(`  → Knowledge points already seeded (${Number(existing[0].count)} entries), skipping.`);
    return;
  }

  // Flatten all knowledge points (including children)
  function flatten(items: KpInput[], parentId: string | null = null): (KpInput & { parentId: string | null })[] {
    const result: (KpInput & { parentId: string | null })[] = [];
    for (const item of items) {
      const { children, ...rest } = item;
      result.push({ ...rest, parentId });
      if (children && children.length > 0) {
        result.push(...flatten(children, null)); // children get parentId set later
      }
    }
    return result;
  }

  const flatList = flatten(curriculum);
  let insertedCount = 0;

  // Insert in batches to avoid hitting parameter limits
  const batchSize = 50;
  for (let i = 0; i < flatList.length; i += batchSize) {
    const batch = flatList.slice(i, i + batchSize);
    await db.insert(schema.knowledgePoints).values(
      batch.map((kp) => ({
        code: kp.code,
        nameZh: kp.nameZh,
        parentId: kp.parentId,
        gradeLevel: kp.gradeLevel as '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | '11' | '12',
        semester: kp.semester,
        category: kp.category,
        sortOrder: kp.sortOrder,
      }))
    );
    insertedCount += batch.length;
  }

  console.log(`  → Inserted ${insertedCount} knowledge points`);
}
