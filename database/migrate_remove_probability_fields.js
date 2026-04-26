const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'crm_system'
};

console.log('数据库配置:', {
  host: dbConfig.host,
  port: dbConfig.port,
  user: dbConfig.user,
  database: dbConfig.database
});

async function runMigration() {
  let connection;
  
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log('数据库连接成功');
    
    console.log('\n=== 开始迁移：删除成交概率相关字段 ===');
    
    console.log('\n1. 检查 customers 表是否存在 probability 字段...');
    const [customerColumns] = await connection.execute(`
      SHOW COLUMNS FROM customers LIKE 'probability'
    `);
    
    if (customerColumns.length > 0) {
      console.log('   发现 probability 字段，正在删除...');
      await connection.execute(`
        ALTER TABLE customers DROP COLUMN probability
      `);
      console.log('   ✅ customers 表的 probability 字段已删除');
    } else {
      console.log('   ℹ️ customers 表不存在 probability 字段，跳过');
    }
    
    console.log('\n2. 检查 follow_ups 表是否存在 probability_after 字段...');
    const [followUpColumns] = await connection.execute(`
      SHOW COLUMNS FROM follow_ups LIKE 'probability_after'
    `);
    
    if (followUpColumns.length > 0) {
      console.log('   发现 probability_after 字段，正在删除...');
      await connection.execute(`
        ALTER TABLE follow_ups DROP COLUMN probability_after
      `);
      console.log('   ✅ follow_ups 表的 probability_after 字段已删除');
    } else {
      console.log('   ℹ️ follow_ups 表不存在 probability_after 字段，跳过');
    }
    
    console.log('\n=== 迁移完成 ===');
    console.log('\n迁移摘要：');
    console.log('- customers 表：删除 probability 字段');
    console.log('- follow_ups 表：删除 probability_after 字段');
    
  } catch (error) {
    console.error('\n❌ 迁移失败:', error.message);
    
    if (error.code === 'ER_BAD_FIELD_ERROR') {
      console.error('\n提示：字段不存在，可能已被删除');
    } else if (error.code === 'ER_NO_SUCH_TABLE') {
      console.error('\n提示：表不存在，请确保数据库已初始化');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('\n提示：数据库连接被拒绝，请检查用户名和密码');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('\n提示：无法连接到数据库服务器，请确保 MySQL 服务已启动');
    }
    
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n数据库连接已关闭');
    }
  }
}

runMigration();
