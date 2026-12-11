<script setup lang="ts">
defineProps<{ value : string }>();
</script>

<template>
    <!-- The color comes from the record, so it cannot be a static class in App.scss -->
    <div
        class="color-swatch"
        :style="{ background : `var(--b-color-${value.toLowerCase()})` }"
    />
</template>
