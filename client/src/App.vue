<template>
  <div id="app">
    <header class="app-header">
      <h1>房地产销售CRM系统</h1>
      <nav class="main-nav">
        <router-link to="/" class="nav-link">首页</router-link>
        <router-link to="/customers" class="nav-link">客户管理</router-link>
        <router-link to="/follow-ups" class="nav-link">跟进记录</router-link>
      </nav>
    </header>
    <main class="app-main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
</script>

<style>
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
</style>
