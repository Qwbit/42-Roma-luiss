#ifndef INTERN_HPP
#define INTERN_HPP

#include "AForm.hpp"
#include <string>
#include <map>

class Intern {
public:
    Intern();
    ~Intern();
    AForm* makeForm(const std::string& formName, const std::string& target);

private:
    typedef AForm* (*FormCreator)(const std::string&);
    struct FormPair {
        const char* name;
        FormCreator creator;
    };
    static const FormPair formPairs[];
};

#endif