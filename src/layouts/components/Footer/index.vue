<template>
  <div class="footer flx-center">
    <a href="#" target="_blank">
      law-helper v{{ version }} | Copyright © 2026-{{ new Date().getFullYear() }} 
    </a>
  </div>
</template>
<script setup lang="ts">
const version: string = __APP_VERSION__;
</script>
<style scoped lang="scss">
@use './index';
</style>
