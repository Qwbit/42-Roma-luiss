#include "Data.hpp"

Data::Data() : id(0), name(""), value(0.0) {
}

Data::Data(int id, const std::string& name, double value)
    : id(id), name(name), value(value) {
}

Data::Data(const Data& other)
    : id(other.id), name(other.name), value(other.value) {
}

Data::~Data() {
}

Data& Data::operator=(const Data& other) {
    if (this != &other) {
        id = other.id;
        name = other.name;
        value = other.value;
    }
    return *this;
}

int Data::getId() const {
    return id;
}

const std::string& Data::getName() const {
    return name;
}

double Data::getValue() const {
    return value;
}

void Data::setId(int newId) {
    id = newId;
}

void Data::setName(const std::string& newName) {
    name = newName;
}

void Data::setValue(double newValue) {
    value = newValue;
}