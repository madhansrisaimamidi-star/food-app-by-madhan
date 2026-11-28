package com.bitedash.entity;

public enum Role {
    CUSTOMER,
    USER,
    ADMIN;

    public boolean isAdmin() {
        return this == ADMIN;
    }
}
